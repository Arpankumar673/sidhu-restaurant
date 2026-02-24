const crypto = require('crypto');
const User = require('../models/User');
const ErrorResponse = require('../utils/errorResponse');
const { sendEmail, emailTemplates } = require('../utils/sendEmail');

// Helper: send token response
const sendTokenResponse = (user, statusCode, res) => {
    const token = user.getSignedJwtToken();
    const options = {
        expires: new Date(Date.now() + process.env.JWT_COOKIE_EXPIRE * 24 * 60 * 60 * 1000),
        httpOnly: true,
        sameSite: 'strict'
    };
    if (process.env.NODE_ENV === 'production') options.secure = true;

    const userData = {
        id: user._id, name: user.name, email: user.email,
        role: user.role, avatar: user.avatar, phone: user.phone,
        loyaltyPoints: user.loyaltyPoints
    };

    res.status(statusCode)
        .cookie('token', token, options)
        .json({ success: true, token, user: userData });
};

// @desc    Register user
// @route   POST /api/v1/auth/register
// @access  Public
exports.register = async (req, res, next) => {
    try {
        const { name, email, password, phone, role } = req.body;
        // Restrict role assignment from public
        const allowedRole = ['customer'].includes(role) ? role : 'customer';
        const user = await User.create({ name, email, password, phone, role: allowedRole });

        // Send welcome email
        try {
            await sendEmail({ email: user.email, subject: 'Welcome to Sidhu Punjabi Restaurant! 🍛', html: emailTemplates.welcomeEmail(user) });
        } catch (err) { console.log('Email error:', err.message); }

        sendTokenResponse(user, 201, res);
    } catch (err) { next(err); }
};

// @desc    Login user
// @route   POST /api/v1/auth/login
// @access  Public
exports.login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return next(new ErrorResponse('Please provide email and password', 400));

        const user = await User.findOne({ email }).select('+password');
        if (!user) return next(new ErrorResponse('Invalid credentials', 401));
        if (!user.isActive) return next(new ErrorResponse('Account deactivated. Contact support.', 401));

        const isMatch = await user.matchPassword(password);
        if (!isMatch) return next(new ErrorResponse('Invalid credentials', 401));

        user.lastLogin = Date.now();
        await user.save({ validateBeforeSave: false });

        sendTokenResponse(user, 200, res);
    } catch (err) { next(err); }
};

// @desc    Logout user
// @route   POST /api/v1/auth/logout
// @access  Private
exports.logout = async (req, res, next) => {
    res.cookie('token', 'none', { expires: new Date(Date.now() + 10 * 1000), httpOnly: true });
    res.status(200).json({ success: true, message: 'Logged out successfully' });
};

// @desc    Get current user
// @route   GET /api/v1/auth/me
// @access  Private
exports.getMe = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select('-__v');
        res.status(200).json({ success: true, data: user });
    } catch (err) { next(err); }
};

// @desc    Update profile
// @route   PUT /api/v1/auth/updateprofile
// @access  Private
exports.updateProfile = async (req, res, next) => {
    try {
        const fieldsToUpdate = { name: req.body.name, phone: req.body.phone, address: req.body.address };
        const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, { new: true, runValidators: true }).select('-__v');
        res.status(200).json({ success: true, data: user });
    } catch (err) { next(err); }
};

// @desc    Update password
// @route   PUT /api/v1/auth/updatepassword
// @access  Private
exports.updatePassword = async (req, res, next) => {
    try {
        const user = await User.findById(req.user.id).select('+password');
        if (!(await user.matchPassword(req.body.currentPassword))) {
            return next(new ErrorResponse('Current password is incorrect', 401));
        }
        user.password = req.body.newPassword;
        await user.save();
        sendTokenResponse(user, 200, res);
    } catch (err) { next(err); }
};

// @desc    Forgot password
// @route   POST /api/v1/auth/forgotpassword
// @access  Public
exports.forgotPassword = async (req, res, next) => {
    try {
        const user = await User.findOne({ email: req.body.email });
        if (!user) return next(new ErrorResponse('No account found with this email', 404));

        const resetToken = user.getResetPasswordToken();
        await user.save({ validateBeforeSave: false });

        const resetUrl = `${process.env.CLIENT_URL}/reset-password.html?token=${resetToken}`;
        const html = `<p>You requested a password reset. Click the link below (valid for 10 minutes):</p>
      <a href="${resetUrl}" style="color: #d4a017;">Reset Password</a>`;

        try {
            await sendEmail({ email: user.email, subject: 'Password Reset Request', html });
            res.status(200).json({ success: true, message: 'Password reset email sent' });
        } catch (err) {
            user.resetPasswordToken = undefined;
            user.resetPasswordExpire = undefined;
            await user.save({ validateBeforeSave: false });
            return next(new ErrorResponse('Email could not be sent', 500));
        }
    } catch (err) { next(err); }
};

// @desc    Reset password
// @route   PUT /api/v1/auth/resetpassword/:resettoken
// @access  Public
exports.resetPassword = async (req, res, next) => {
    try {
        const resetPasswordToken = crypto.createHash('sha256').update(req.params.resettoken).digest('hex');
        const user = await User.findOne({
            resetPasswordToken,
            resetPasswordExpire: { $gt: Date.now() }
        });
        if (!user) return next(new ErrorResponse('Invalid or expired token', 400));
        user.password = req.body.password;
        user.resetPasswordToken = undefined;
        user.resetPasswordExpire = undefined;
        await user.save();
        sendTokenResponse(user, 200, res);
    } catch (err) { next(err); }
};
