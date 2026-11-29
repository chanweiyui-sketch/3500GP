// 回归测试：验证第 6–11 项修复 + 核心流程未被破坏
const BASE = 'http://127.0.0.1:3000';
const R = [];
const t = (id, name, ok, detail) => { R.push({ id, name, ok: !!ok, detail: detail || '' });
    console.log(`${ok ? 'PASS' : 'FAIL'} ${id} ${name}${detail ? ' ｜ ' + detail : ''}`); };

async function api(method, p, body, rawBody) {
    const opts = { method, headers: {} };
    if (rawBody !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = rawBody; }
    else if (body !== undefined) { opts.headers['Content-Type'] = 'application/json'; opts.body = JSON.stringify(body); }
    const res = await fetch(BASE + p, opts);
    const text = await res.text();
    let json = null; try { json = text ? JSON.parse(text) : null; } catch (e) { }
    return { status: res.status, json, text, headers: res.headers };
}

(async () => {
    // ---- 第 6 项：413 / 400 ----
    const big = await api('POST', '/api/orders', null, JSON.stringify({ orderNo: 'X', cargo: 'x'.repeat(200000) }));
    t('R01', '200KB 请求体 → 413', big.status === 413, `status=${big.status} msg=${big.json && big.json.message}`);

    const badJson = await api('POST', '/api/orders', null, '{"orderNo": "A", ');
    t('R02', '非法 JSON → 400', badJson.status === 400, `status=${badJson.status} msg=${badJson.json && badJson.json.message}`);

    // ---- 第 7 项：重复键友好提示 ----
    const dupDrvBody = { driverId: 'REGRESS-DRV', name: 'Dup', phone: '9000 0000', vehicle: 'RG 1', capacity: 3 };
    await api('POST', '/api/drivers', dupDrvBody);
    const dupDrv = await api('POST', '/api/drivers', dupDrvBody);
    const dupMsg = JSON.stringify(dupDrv.json || {});
    t('R03', '重复 Driver ID → 友好文案，无 E11000', dupDrv.status === 400 && !/E11000|collection|index:/.test(dupMsg),
        `status=${dupDrv.status} msg=${dupDrv.json && dupDrv.json.message}`);

    const ord = { orderNo: 'REGRESS-ORD', shipper: 'S', origin: 'O', consignee: 'C', destination: 'D', cargo: 'G', weight: 2 };
    const o1 = await api('POST', '/api/orders', ord);
    const dupOrd = await api('POST', '/api/orders', ord);
    t('R04', '重复 Order No. → 友好文案', dupOrd.status === 400 && /already in use/i.test(JSON.stringify(dupOrd.json)),
        `status=${dupOrd.status} msg=${dupOrd.json && dupOrd.json.message}`);

    // ---- 第 8 项：长度与数值下限 ----
    const longCargo = await api('POST', '/api/orders', Object.assign({}, ord, { orderNo: 'REGRESS-LONG', cargo: 'A'.repeat(5000) }));
    t('R05', '5000 字符 cargo → 400', longCargo.status === 400,
        `status=${longCargo.status} msg=${(longCargo.json && longCargo.json.message || '').slice(0, 70)}`);

    const longName = await api('POST', '/api/drivers', { driverId: 'REGRESS-LN', name: 'N'.repeat(200), phone: '1', vehicle: 'V', capacity: 1 });
    t('R06', '200 字符司机名 → 400', longName.status === 400,
        `status=${longName.status} msg=${(longName.json && longName.json.message || '').slice(0, 60)}`);

    const negCap = await api('POST', '/api/drivers', { driverId: 'REGRESS-NEG', name: 'Neg', phone: '1', vehicle: 'V', capacity: -5 });
    const negW = await api('POST', '/api/orders', Object.assign({}, ord, { orderNo: 'REGRESS-NEGW', weight: -3 }));
    t('R07', '负值容量/重量被拒（连带修复）', negCap.status === 400 && negW.status === 400,
        `capacity=${negCap.status} weight=${negW.status}`);

    // ---- 第 10 项：安全头 / 根路径 / favicon ----
    const home = await fetch(BASE + '/Homepage.html');
    t('R08', '移除 X-Powered-By', !home.headers.get('x-powered-by'), `x-powered-by=${home.headers.get('x-powered-by')}`);
    t('R09', '安全响应头齐全', !!home.headers.get('content-security-policy') && !!home.headers.get('x-frame-options')
        && !!home.headers.get('x-content-type-options'),
        `csp=${!!home.headers.get('content-security-policy')} xfo=${home.headers.get('x-frame-options')} nosniff=${home.headers.get('x-content-type-options')}`);

    const root = await fetch(BASE + '/', { redirect: 'manual' });
    t('R10', 'GET / → 302 跳登录页', root.status === 302 && /Homepage\.html/.test(root.headers.get('location') || ''),
        `status=${root.status} location=${root.headers.get('location')}`);

    const icon = await fetch(BASE + '/favicon.ico');
    t('R11', 'favicon 不再 404', icon.status === 204, `status=${icon.status}`);

    // ---- 核心流程：创建 → 指派 → 终止 → 删除 ----
    const drv = await api('POST', '/api/drivers', { driverId: 'REGRESS-OK', name: 'Regress Driver', phone: '9000 1234', vehicle: 'RG OK', capacity: 5 });
    const drvId = drv.json && drv.json.driver && drv.json.driver._id;
    const pend = await api('POST', '/api/orders', Object.assign({}, ord, { orderNo: 'REGRESS-PEND', weight: 3 }));
    const pendId = pend.json && pend.json.order && pend.json.order._id;
    t('R12', '创建司机/订单仍正常', drv.status === 201 && pend.status === 201, `driver=${drv.status} order=${pend.status}`);

    const assign = await api('PUT', `/api/orders/${pendId}/assign`, { driverId: drvId });
    const term = await api('PUT', `/api/orders/${pendId}/terminate`, { reason: 'Regression test', notes: '' });
    t('R13', '指派 → 终止链路正常', assign.status === 200 && term.status === 200,
        `assign=${assign.status} terminate=${term.status}`);

    const delDrv = await api('DELETE', `/api/drivers/${drvId}`);
    t('R14', '有历史的司机仍禁止删除', delDrv.status === 400, `status=${delDrv.status}`);

    const stats = await api('GET', '/api/dashboard/stats');
    t('R15', 'Dashboard 统计接口正常', stats.status === 200 && stats.json.success === true,
        `total=${stats.json && stats.json.orders.total}`);

    // ---- 清理 ----
    const dOrder = await api('DELETE', `/api/orders/${pendId}`);
    const cleanupOrders = await api('GET', '/api/orders');
    const leftOver = cleanupOrders.json.filter(o => /^REGRESS-/.test(o.orderNo));
    for (const o of leftOver) {
        if (o.status === 'Pending Driver Assignment' && !o.driver) await api('DELETE', `/api/orders/${o._id}`);
    }
    console.log(`\n清理：终止订单删除=${dOrder.status}，剩余 REGRESS- 订单=${leftOver.length}`);

    const failed = R.filter(x => !x.ok);
    console.log(`\n==== ${R.length} 项，通过 ${R.length - failed.length}，失败 ${failed.length} ====`);
    if (failed.length) console.log('失败:', failed.map(f => f.id + ' ' + f.name).join(' / '));
})();
