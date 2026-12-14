import nodemailer from 'nodemailer';

const notificationLog = [];
let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT) || 587,
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }
  return transporter;
};

export const getRecentNotifications = () => [...notificationLog];

export const sendTicketNotification = async ({ to, subject, text, ticketNumber, event }) => {
  if (!to) return null;

  const entry = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    to,
    subject,
    text,
    ticketNumber: ticketNumber || null,
    event: event || 'ticket_update',
    mode: 'simulated',
    sentAt: new Date().toISOString(),
  };

  try {
    const activeTransporter = getTransporter();
    if (activeTransporter) {
      await activeTransporter.sendMail({
        from: process.env.SMTP_FROM || 'ResolveX IT Support <support@resolvex.local>',
        to,
        subject,
        text,
      });
      entry.mode = 'smtp';
    } else if (process.env.NODE_ENV !== 'test') {
      console.log(`[MAILER:SIMULATED] To: ${to} | Subject: ${subject}`);
    }
  } catch (err) {
    entry.mode = 'failed';
    entry.error = err.message;
    if (process.env.NODE_ENV !== 'test') {
      console.warn(`[MAILER] Failed to send email to ${to}: ${err.message}`);
    }
  }

  notificationLog.unshift(entry);
  if (notificationLog.length > 50) {
    notificationLog.pop();
  }
  return entry;
};
