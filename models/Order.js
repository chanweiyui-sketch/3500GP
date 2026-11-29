const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({

    orderNo: {
        type: String,
        required: true,
        unique: true,
        trim: true,
        maxlength: [30, 'Order No. must be 30 characters or fewer.']
    },
    shipper: {
        type: String,
        required: true,
        trim: true,
        maxlength: [80, 'Shipper must be 80 characters or fewer.']
    },
    origin: {
        type: String,
        required: true,
        trim: true,
        maxlength: [100, 'Origin must be 100 characters or fewer.']
    },
    consignee: {
        type: String,
        required: true,
        trim: true,
        maxlength: [80, 'Consignee must be 80 characters or fewer.']
    },
    destination: {
        type: String,
        required: true,
        trim: true,
        maxlength: [100, 'Destination must be 100 characters or fewer.']
    },
    cargo: {
        type: String,
        required: true,
        trim: true,
        maxlength: [120, 'Cargo details must be 120 characters or fewer.']
    },
    weight: {
        type: Number,
        required: true,
        min: [0.01, 'Weight must be greater than 0 tons.']
    },
    driver: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Driver',
        default: null
    },
    status: {
        type: String,
        enum: [
            'Pending Driver Assignment',
            'Assigned',
            'In Transit',
            'Delivered',
            'Terminated'
        ],
        default: 'Pending Driver Assignment'
    },
    terminationReason: {
        type: String,
        default: '',
        maxlength: [200, 'Termination reason must be 200 characters or fewer.']
    },
    additionalNotes: {
        type: String,
        default: '',
        maxlength: [500, 'Additional notes must be 500 characters or fewer.']
    }
});
module.exports = mongoose.model('Order', orderSchema);
