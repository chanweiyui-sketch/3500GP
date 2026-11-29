// 清理回归测试数据，并核对是否回到原始状态
const mongoose = require('mongoose');
const fs = require('fs');

(async () => {
    await mongoose.connect(fs.readFileSync('_test/_uri.txt', 'utf8').trim(), { serverSelectionTimeoutMS: 12000 });
    const db = mongoose.connection.db;
    const drivers = db.collection('drivers');
    const orders = db.collection('orders');

    const rgOrders = await orders.find({ orderNo: /^REGRESS-/ }).toArray();
    const ids = rgOrders.map(o => o._id);
    const unbind = await drivers.updateMany({ currentOrder: { $in: ids } }, { $set: { currentOrder: null, status: 'Available' } });
    const d1 = await orders.deleteMany({ orderNo: /^REGRESS-/ });
    const d2 = await drivers.deleteMany({ driverId: /^REGRESS-/ });
    console.log(`清理：解绑 ${unbind.modifiedCount}，删订单 ${d1.deletedCount}，删司机 ${d2.deletedCount}`);

    console.log(`\n最终：司机 ${await drivers.countDocuments()} 条，订单 ${await orders.countDocuments()} 条`);
    (await drivers.find().toArray()).forEach(d => console.log(`  ${d.driverId} | ${d.name} | ${d.status} | ${d.currentOrder || '-'}`));
    (await orders.find().toArray()).forEach(o => console.log(`  ${o.orderNo} | ${o.status}`));
    process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
