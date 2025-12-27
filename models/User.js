const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    },
    isInterested: {
        type: Boolean,
        default: false
    },
    joinedAt: {
        type: Date,
        default: null
    }
});

module.exports = mongoose.model('User', userSchema);