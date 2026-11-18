const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({

    driverId: {
        type: String,
        required: true,
        unique: true
    },

    name: {
        type: String,
        required: true
    },

    phone: {
        type: String,
        required: true
    },

    vehicle: {
        type: String,
        required: true
    },

    capacity: {
        type: Number,
        required: true
    },

    status: {
        type: String,
        enum: ['Available', 'In Transit', 'Offline', 'Suspended'],
        default: 'Available'
    },

    currentOrder: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Order',
        default: null
    }

});

module.exports = mongoose.model('Driver', driverSchema);