const ErrorResponse = require('../utils/errorResponse');
const logger = require('../utils/logger');

const errorHandler = (err, req, res, next) => {
    let error = { ...err };
    error.message = err.message;

    // Log the error
    logger.error(`${err.name}: ${err.message}`, {
        url: req.originalUrl,
        method: req.method,
        stack: err.stack
    });

    // Log for dev (optional if using Winston console transport)
    if (process.env.NODE_ENV === 'development') {
        console.error('❌ Error Details:', err);
    }

    // Mongoose bad ObjectId
    if (err.name === 'CastError') {
        error = new ErrorResponse(`Resource not found with id: ${err.value}`, 404);
    }

    // Mongoose duplicate key
    if (err.code === 11000) {
        const field = Object.keys(err.keyValue)[0];
        error = new ErrorResponse(`${field.charAt(0).toUpperCase() + field.slice(1)} already exists`, 400);
    }

    // Mongoose validation error
    if (err.name === 'ValidationError') {
        const message = Object.values(err.errors).map(val => val.message).join(', ');
        error = new ErrorResponse(message, 400);
    }

    // JWT errors
    if (err.name === 'JsonWebTokenError') {
        error = new ErrorResponse('Invalid token. Please log in again.', 401);
    }
    if (err.name === 'TokenExpiredError') {
        error = new ErrorResponse('Token expired. Please log in again.', 401);
    }

    res.status(error.statusCode || 500).json({
        success: false,
        message: error.message || 'Internal Server Error',
        ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
    });
};

module.exports = errorHandler;
