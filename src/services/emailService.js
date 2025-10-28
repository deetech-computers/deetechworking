import emailjs from '@emailjs/browser';

// Your EmailJS credentials
const EMAILJS_PUBLIC_KEY = 'CBbrohaBqT3R-haon';
const EMAILJS_SERVICE_ID = 'service_lixosu5';
const EMAILJS_TEMPLATES = {
  WELCOME: 'template_4hxu44j',
  ORDER_CONFIRMATION: 'template_h3ax6ms',
};

// Initialize EmailJS
emailjs.init(EMAILJS_PUBLIC_KEY);

export const sendWelcomeEmail = async (userEmail, userName) => {
  try {
    // ✅ FIX: Validate email before sending
    if (!userEmail || userEmail.trim() === '') {
      console.error('Email validation failed: Empty email address');
      throw new Error('Recipient email address is required');
    }

    // ✅ FIX: Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userEmail.trim())) {
      console.error('Email validation failed: Invalid email format', userEmail);
      throw new Error('Invalid email address format');
    }

    const templateParams = {
      to_email: userEmail.trim(), // ✅ FIX: Trim and ensure it's clean
      to_name: userName || 'Valued Customer', // ✅ FIX: Fallback name
      from_name: 'DEETECH COMPUTERS',
      company_name: 'DEETECH COMPUTERS',
      welcome_message: `Welcome to DEETECH COMPUTERS, ${userName || 'Valued Customer'}! We're excited to have you on board.`,
      website_url: window.location.origin,
      login_url: `${window.location.origin}/login`,
      support_email: 'deetechcomputers1@gmail.com',
      support_phone: '+233591755964',
      current_year: new Date().getFullYear(),
    };

    console.log('Sending welcome email to:', userEmail);
    
    const result = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATES.WELCOME,
      templateParams
    );

    console.log('Welcome email sent successfully:', result);
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send welcome email:', error);
    return { success: false, error };
  }
};

export const sendOrderConfirmation = async (userEmail, orderData) => {
  try {
    // ✅ FIX: Add email validation here too
    if (!userEmail || userEmail.trim() === '') {
      throw new Error('Recipient email address is required');
    }

    const templateParams = {
      to_email: userEmail.trim(),
      to_name: orderData.customerName || 'Valued Customer',
      order_id: orderData.orderId,
      order_date: new Date().toLocaleDateString(),
      order_time: new Date().toLocaleTimeString(),
      order_total: `GH₵ ${orderData.total?.toFixed(2) || '0.00'}`,
      items_list: orderData.items?.map(item => 
        `${item.name} x ${item.quantity} - GH₵ ${item.price?.toFixed(2)}`
      ).join('\n') || 'No items',
      shipping_address: orderData.shippingAddress || 'Not specified',
      payment_method: orderData.paymentMethod || 'Not specified',
      delivery_estimate: '3-5 business days',
      from_name: 'DEETECH COMPUTERS',
      company_name: 'DEETECH COMPUTERS',
      support_email: 'deetechcomputers1@gmail.com',
      support_phone: '+233591755964',
      website_url: window.location.origin,
      current_year: new Date().getFullYear(),
    };

    const result = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATES.ORDER_CONFIRMATION,
      templateParams
    );

    console.log('Order confirmation email sent successfully:', result);
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    return { success: false, error };
  }
};

export const sendPasswordResetEmail = async (userEmail, resetToken) => {
  try {
    // ✅ FIX: Add email validation here too
    if (!userEmail || userEmail.trim() === '') {
      throw new Error('Recipient email address is required');
    }

    const resetLink = `${window.location.origin}/reset-password?token=${resetToken}`;
    
    const templateParams = {
      to_email: userEmail.trim(),
      reset_link: resetLink,
      from_name: 'DEETECH COMPUTERS',
      company_name: 'DEETECH COMPUTERS',
      support_email: 'deetechcomputers1@gmail.com',
      expiry_time: '1 hour',
      website_url: window.location.origin,
      current_year: new Date().getFullYear(),
      welcome_message: `You requested a password reset. Click the link below to reset your password. This link will expire in 1 hour.`,
    };

    const result = await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATES.WELCOME,
      templateParams
    );

    console.log('Password reset email sent successfully:', result);
    return { success: true, result };
  } catch (error) {
    console.error('Failed to send password reset email:', error);
    return { success: false, error };
  }
};

export default {
  sendWelcomeEmail,
  sendOrderConfirmation,
  sendPasswordResetEmail,
};