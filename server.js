const express = require('express');
const mongoose = require('mongoose');
const dotenv = require('dotenv');
const path = require('path');

const Driver = require('./models/Driver');
const Order = require('./models/Order');

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

app.use(express.urlencoded({ extended: true }));

async function findDriver(identifier, session = null) {
    let query;
    if (mongoose.Types.ObjectId.isValid(identifier) && String(identifier).length === 24) {
        query = Driver.findById(identifier);
    } else {
        query = Driver.findOne({ driverId: identifier });
    }
    if (session) {
        query = query.session(session);
    }
    return await query;
}

async function findOrder(identifier, session = null) {
    let query;
    if (mongoose.Types.ObjectId.isValid(identifier) && String(identifier).length === 24) {
        query = Order.findById(identifier);
    } else {
        query = Order.findOne({ orderNo: identifier });
    }
    if (session) {
        query = query.session(session);
    }
    return await query;
}

app.get('/api/dashboard/stats', async (req, res) => {
    try {
        if (mongoose.connection.readyState !== 1) {
            return res.status(503).json({
                success: false,
                message: 'MongoDB is not connected.'
            });
        }
        const [
            totalOrders,
            pendingOrders,
            assignedOrders,
            inTransitOrders,
            deliveredOrders,
            terminatedOrders,
            onDutyDrivers,
            availableDrivers,
            offlineDrivers,
            suspendedDrivers,
            totalDrivers
        ] = await Promise.all([
            Order.countDocuments(),
            Order.countDocuments({ status: 'Pending Driver Assignment' }),
            Order.countDocuments({ status: 'Assigned' }),
            Order.countDocuments({ status: 'In Transit' }),
            Order.countDocuments({ status: 'Delivered' }),
            Order.countDocuments({ status: 'Terminated' }),
            Driver.countDocuments({ status: 'In Transit' }),
            Driver.countDocuments({ status: 'Available' }),
            Driver.countDocuments({ status: 'Offline' }),
            Driver.countDocuments({ status: 'Suspended' }),
            Driver.countDocuments()
        ]);
        const activeOrders = assignedOrders + inTransitOrders;
        const standbyDrivers = availableDrivers;
        const statistics = {
            success: true,
            orders: {
                total: totalOrders,
                pending: pendingOrders,
                assigned: assignedOrders,
                inTransit: inTransitOrders,
                active: activeOrders,
                delivered: deliveredOrders,
                terminated: terminatedOrders
            },
            drivers: {
                total: totalDrivers,
                onDuty: onDutyDrivers,
                available: availableDrivers,
                standby: standbyDrivers,
                offline: offlineDrivers,
                suspended: suspendedDrivers
            }
        };
        res.status(200).json(statistics);
    } catch (err) {
        console.error('Dashboard Statistics Error:', err);
        res.status(500).json({
            success: false,
            message: 'Unable to load Dashboard Statistics',
            error: err.message
        });
    }
});

app.get('/api/drivers', async (req, res) => {
    try {
        const drivers = await Driver.find();
        res.status(200).json(drivers);
    } catch (err) {
        console.error('Error loading drivers:', err);
        res.status(500).json({
            message: 'Error loading drivers',
            error: err.message
        });
    }
});

app.post('/api/drivers', async (req, res) => {
    try {
        const newDriver = new Driver({
            driverId: req.body.driverId,
            name: req.body.name,
            phone: req.body.phone,
            vehicle: req.body.vehicle,
            capacity: req.body.capacity,
            status: 'Available',
            currentOrder: null
        });
        const savedDriver = await newDriver.save();
        res.status(201).json({
            message: 'Driver created successfully',
            driver: savedDriver
        });
    } catch (err) {
        console.error('Error creating driver:', err);
        res.status(400).json({
            message: 'Error creating driver',
            error: err.message
        });
    }
});

app.put('/api/drivers/:id', async (req, res) => {
    try {
        const driver = await findDriver(req.params.id);
        if (!driver) {
            return res.status(404).json({ message: 'Driver not found' });
        }
        const driverId = String(req.body.driverId || '').trim();
        const name = String(req.body.name || '').trim();
        const phone = String(req.body.phone || '').trim();
        const vehicle = String(req.body.vehicle || '').trim();
        const capacity = Number(req.body.capacity);
        if (!driverId || !name || !phone || !vehicle) {
            return res.status(400).json({ message: 'All Driver fields are required.' });
        }
        if (!Number.isFinite(capacity) || capacity <= 0) {
            return res.status(400).json({ message: 'Capacity must be a number greater than 0.' });
        }
        const duplicateDriver = await Driver.findOne({
            driverId: driverId,
            _id: { $ne: driver._id }
        });
        if (duplicateDriver) {
            return res.status(400).json({ message: 'This Driver ID is already in use.' });
        }
        if (driver.currentOrder) {
            const activeOrder = await Order.findById(driver.currentOrder);
            if (activeOrder && capacity < activeOrder.weight) {
                return res.status(400).json({
                    message: 'Capacity cannot be lower than the weight of the current Order.'
                });
            }
        }
        driver.driverId = driverId;
        driver.name = name;
        driver.phone = phone;
        driver.vehicle = vehicle;
        driver.capacity = capacity;
        const updatedDriver = await driver.save();
        res.status(200).json({
            message: 'Driver updated successfully',
            driver: updatedDriver
        });
    } catch (err) {
        console.error('Error updating driver:', err);
        if (err.code === 11000) {
            return res.status(400).json({ message: 'This Driver ID is already in use.' });
        }
        res.status(500).json({
            message: 'Error updating driver',
            error: err.message
        });
    }
});

app.delete('/api/drivers/:id', async (req, res) => {
    try {
        const driver = await findDriver(req.params.id);
        if (!driver) {
            return res.status(404).json({ message: 'Driver not found' });
        }
        if (driver.currentOrder) {
            return res.status(400).json({
                message: 'Cannot delete this Driver because the Driver has an active Order.'
            });
        }
        const activeOrder = await Order.findOne({
            driver: driver._id,
            status: {
                $in: ['Assigned', 'In Transit']
            }
        });
        if (activeOrder) {
            return res.status(400).json({
                message: 'Cannot delete this Driver because the Driver is assigned to an active Order.'
            });
        }
        const historicalOrder = await Order.exists({ driver: driver._id });
        if (historicalOrder) {
            return res.status(400).json({
                message: 'This Driver has Order history and cannot be deleted. Consider changing the Driver status to Suspended instead.'
            });
        }
        await Driver.findByIdAndDelete(driver._id);
        res.status(200).json({
            message: 'Driver deleted successfully',
            driverId: driver.driverId
        });
    } catch (err) {
        console.error('Error deleting driver:', err);
        res.status(500).json({
            message: 'Error deleting driver',
            error: err.message
        });
    }
});

app.get('/api/orders', async (req, res) => {
    try {
        const orders = await Order.find().populate('driver');
        res.status(200).json(orders);
    } catch (err) {
        console.error('Error loading orders:', err);
        res.status(500).json({
            message: 'Error loading orders',
            error: err.message
        });
    }
});

app.post('/api/orders', async (req, res) => {
    try {
        const newOrder = new Order({
            orderNo: req.body.orderNo,
            shipper: req.body.shipper,
            origin: req.body.origin,
            consignee: req.body.consignee,
            destination: req.body.destination,
            cargo: req.body.cargo,
            weight: req.body.weight,
            driver: null,
            status: 'Pending Driver Assignment'
        });
        const savedOrder = await newOrder.save();
        res.status(201).json({
            message: 'Order created successfully',
            order: savedOrder
        });
    } catch (err) {
        console.error('Error creating order:', err);
        res.status(400).json({
            message: 'Error creating order',
            error: err.message
        });
    }
});

app.delete('/api/orders/:id', async (req, res) => {
    try {
        const orderId = req.params.id;
        if (!mongoose.Types.ObjectId.isValid(orderId) || String(orderId).length !== 24) {
            return res.status(400).json({ message: 'Invalid Order ID' });
        }
        const order = await Order.findById(orderId);
        if (!order) {
            return res.status(404).json({ message: 'Order not found' });
        }
        if (order.status !== 'Pending Driver Assignment' || order.driver != null) {
            return res.status(400).json({ message: 'Only pending unassigned orders can be deleted.' });
        }
        await Order.findByIdAndDelete(orderId);
        res.status(200).json({
            message: 'Order deleted successfully',
            orderNo: order.orderNo
        });
    } catch (err) {
        console.error('Error deleting order:', err);
        res.status(500).json({
            message: 'Error deleting order',
            error: err.message
        });
    }
});

app.put('/api/orders/:id/assign', async (req, res) => {
    let session;
    try {
        session = await mongoose.startSession();
        let result;
        await session.withTransaction(async () => {
            const order = await findOrder(req.params.id, session);
            if (!order) {
                throw new Error('Order not found');
            }
            const driverIdentifier = req.body.driverId;
            if (!driverIdentifier) {
                throw new Error('Driver ID is required');
            }
            const driver = await findDriver(driverIdentifier, session);
            if (!driver) {
                throw new Error('Driver not found');
            }
            if (order.status !== 'Pending Driver Assignment') {
                throw new Error('This Order cannot be assigned because it is not pending assignment.');
            }
            if (driver.status !== 'Available' || driver.currentOrder) {
                throw new Error('This Driver is not available.');
            }
            if (Number(driver.capacity) < Number(order.weight)) {
                throw new Error('Driver capacity is insufficient for this Order.');
            }
            order.driver = driver._id;
            order.status = 'Assigned';
            driver.currentOrder = order._id;
            driver.status = 'In Transit';
            await order.save({ session });
            await driver.save({ session });
            result = {
                message: 'Driver assigned successfully',
                order: order,
                driver: driver
            };
        });
        res.status(200).json(result);
    } catch (err) {
        console.error('Error assigning driver:', err);
        res.status(400).json({
            message: 'Error assigning driver',
            error: err.message
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
});

app.put('/api/orders/:id/terminate', async (req, res) => {
    let session;
    try {
        session = await mongoose.startSession();
        let result;
        await session.withTransaction(async () => {
            const order = await findOrder(req.params.id, session);
            if (!order) {
                throw new Error('Order not found');
            }
            if (!['Assigned', 'In Transit'].includes(order.status)) {
                throw new Error('Only an assigned or in-transit Order can be terminated.');
            }
            const terminationReason = req.body.terminationReason || req.body.reason;
            const additionalNotes =
                req.body.additionalNotes ||
                req.body.notes || '';
            if (!terminationReason) {
                throw new Error('Termination reason is required.');
            }
            order.status = 'Terminated';
            order.terminationReason = terminationReason;
            order.additionalNotes = additionalNotes;
            if (order.driver) {
                const driver = await Driver.findById(
                    order.driver
                ).session(session);
                if (driver) {
                    if (driver.currentOrder && driver.currentOrder.toString() === order._id.toString()) {
                        driver.currentOrder = null;
                        if (driver.status !== 'Offline' && driver.status !== 'Suspended') {
                            driver.status = 'Available';
                        }
                        await driver.save({ session });
                    }
                }
            }
            await order.save({ session });
            result = {
                message: 'Delivery terminated successfully',
                order: order
            };
        });
        res.status(200).json(result);
    } catch (err) {
        console.error('Error terminating delivery:', err);
        res.status(400).json({
            message: 'Error terminating delivery',
            error: err.message
        });
    } finally {
        if (session) {
            await session.endSession();
        }
    }
});

app.use(express.static(path.join(__dirname, 'Web')));

app.use('/api', (req, res) => {
    console.log('API ROUTE NOT FOUND:', req.method, req.originalUrl);
    res.status(404).json({
        success: false,
        message: 'API route not found',
        path: req.originalUrl
    });
});

app.use((req, res) => {
    res.status(404).send('Page not found.');
});

app.use((err, req, res, next) => {
    console.error('Express Error:', err);
    if (res.headersSent) {
        return next(err);
    }
    res.status(500).json({
        success: false,
        message: 'Internal Server Error',
        error: err.message
    });
});


async function startServer() {
    try {
        if (!process.env.MONGODB_URI) {
            throw new Error('MONGODB_URI is missing.');
        }

        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB connected.');

        app.listen(PORT, () => {
            console.log(`Server running at http://localhost:${PORT}/HomePage.html`);
        });
    } catch (err) {
        console.error('Server startup failed:', err.message);
        process.exit(1);
    }
}
startServer();