const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({

    orderNo: {
        type: String,
        required: true,
        unique: true
    },

    shipper: {
        type: String,
        required: true
    },

    origin: {
        type: String,
        required: true
    },

    consignee: {
        type: String,
        required: true
    },

    destination: {
        type: String,
        required: true
    },

    cargo: {
        type: String,
        required: true
    },

    weight: {
        type: Number,
        required: true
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
    default: ''
    },

    additionalNotes: {
    type: String,
    default: ''
    }
});
module.exports = mongoose.model('Order', orderSchema);