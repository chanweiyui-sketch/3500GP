const mongoose = require('mongoose');

const driverSchema = new mongoose.Schema({
    driverId: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxlength: [20, 'Driver ID must be 20 characters or fewer.']
    },
    name: {
        type: String,
        required: true,
        trim: true,
        maxlength: [60, 'Driver name must be 60 characters or fewer.']
    },
    phone: {
        type: String,
        required: true,
        trim: true,
        maxlength: [20, 'Phone number must be 20 characters or fewer.']
    },
    vehicle: {
        type: String,
        required: true,
        trim: true,
        maxlength: [30, 'Vehicle number must be 30 characters or fewer.']
    },
    capacity: {
        type: Number,
        required: true,
        min: [0.01, 'Capacity must be greater than 0 tons.']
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
