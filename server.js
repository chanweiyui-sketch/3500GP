const express = require('express');
const mongoose = require('mongoose');
require('dotenv').config();
const Driver = require('./models/Driver');
const Order = require('./models/Order');
const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
// Serve Frontend files
app.use(express.static('public'));

// Test route
app.get('/api/test', (req, res) => {
    res.json({
        message: 'Logistics Management System Backend is running!'
    });
});

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
    .then(() => {
        console.log('Connected to MongoDB Atlas');
        app.listen(process.env.PORT || 3000, () => {
            console.log(`Server running on port ${process.env.PORT || 3000}`);
        });
    })
    .catch((err) => {
    console.error('MongoDB connection failed:');
    console.error(err);
});

// Get all drivers
app.get('/api/drivers', async (req, res) => {
    try {
        const drivers = await Driver.find();

        res.json(drivers);
    }
    catch (err) {
        res.status(500).json({
            message: 'Error retrieving drivers',
            error: err.message
        });
    }
});

// Add initial drivers
app.post('/api/drivers/seed', async (req, res) => {
    try {
        const drivers = await Driver.insertMany([
            {
                driverId: 'DRV-001',
                name: 'Chen Zhiqiang',
                phone: '9811 2233',
                vehicle: 'TK 8892',
                capacity: 10,
                status: 'In Transit'
            },
            {
                driverId: 'DRV-002',
                name: 'Li Changsheng',
                phone: '6244 5566',
                vehicle: 'UY 3340',
                capacity: 3.5,
                status: 'Available'
            },
            {
                driverId: 'DRV-003',
                name: 'Zhang Jianguo',
                phone: '9788 9900',
                vehicle: 'VF 7762',
                capacity: 24,
                status: 'Available'
            },
            {
                driverId: 'DRV-004',
                name: 'Zhao Ming',
                phone: '5433 2211',
                vehicle: 'SL 5512',
                capacity: 6,
                status: 'Offline'
            }
        ]);
        res.status(201).json(drivers);
    }
    catch (err) {
        res.status(500).json({
            message: 'Error adding drivers',
            error: err.message
        });
    }
});

// Add initial orders
app.post('/api/orders/seed', async (req, res) => {
    try {
        // Find existing drivers
        const chen = await Driver.findOne({ driverId: 'DRV-001' });
        const li = await Driver.findOne({ driverId: 'DRV-002' });

        if (!chen || !li) {
            return res.status(400).json({
                message: 'Please seed drivers first'
            });
        }

        // Check whether orders already exist
        const existingOrder = await Order.findOne({
            orderNo: 'ORD-20261013-001'
        });

        if (existingOrder) {
            return res.status(400).json({
                message: 'Orders have already been added'
            });
        }

        const orders = await Order.insertMany([
            {
                orderNo: 'ORD-20261013-001',
                shipper: 'Shunda Electronics',
                origin: 'Tsing Yi Kerry Logistics Centre',
                consignee: 'Fortress',
                destination: 'Times Square Store, Causeway Bay',
                cargo: 'Smart Home Appliances',
                weight: 3.8,
                driver: chen._id,
                status: 'In Transit'
            },
            {
                orderNo: 'ORD-20261013-002',
                shipper: 'Lianchuang Precision',
                origin: 'Kwai Chung Container Port Terminal 3 Logistics Park',
                consignee: 'Tech Research Institute',
                destination: 'Hong Kong Science Park, Sha Tin',
                cargo: 'Precision Electronic Component Modules',
                weight: 5.2,
                driver: null,
                status: 'Pending Driver Assignment'
            },
            {
                orderNo: 'ORD-20261012-089',
                shipper: 'Jiajia Fresh',
                origin: 'Tuen Mun River Trade Terminal Cold Chain Warehouse',
                consignee: 'PARKnSHOP Supermarket',
                destination: 'Choi Yuen Plaza Centre, Sheung Shui',
                cargo: 'Low-Temperature Dairy & Frozen Ingredients',
                weight: 2.8,
                driver: li._id,
                status: 'Delivered'
            }
        ]);

        // Update Chen's current active order
        await Driver.findByIdAndUpdate(chen._id, {
            currentOrder: orders[0]._id
        });

        res.status(201).json(orders);
    }
    catch (err) {
        res.status(500).json({
            message: 'Error adding orders',
            error: err.message
        });
    }
});