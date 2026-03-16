import { Resend } from 'resend';
import dotenv from 'dotenv';

dotenv.config();

const resend = new Resend(process.env.RESEND_API_KEY);

export async function sendWelcomeEmail(email, name) {
  return resend.emails.send({
    from: 'PARANO.IA <coach@paranoia.health>',
    to: email,
    subject: '🧠⚡ Bienvenido a PARANO.IA - Tu nuevo yo empieza hoy',
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 500px; margin: 0 auto; padding: 40px 20px; background: #0a0a0a; color: #fff; border-radius: 16px;">
        <h1 style="font-size: 28px; text-align: center;">🧠⚡ PARANO.IA</h1>
        <p style="font-size: 18px; text-align: center; color: #a78bfa;">Hey ${name}! 🎉</p>
        <p style="color: #d1d5db; line-height: 1.6;">
          Tu coach de salud con IA ya está listo para hackear tu cuerpo y llevarte al siguiente nivel.
        </p>
        <p style="color: #d1d5db; line-height: 1.6;">
          Cuéntame sobre ti, mándame fotos de lo que comes, y juntos vamos a crear la mejor versión de ti. Sin rutinas aburridas, con datos y con ganas. 💪
        </p>
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}" style="background: linear-gradient(135deg, #8b5cf6, #ec4899); color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: bold; font-size: 16px;">
            Empezar ahora 🚀
          </a>
        </div>
      </div>
    `
  });
}

export async function sendDailyMotivation(email, name, message) {
  return resend.emails.send({
    from: 'PARANO.IA <coach@paranoia.health>',
    to: email,
    subject: `💪 ${name}, tu dosis diaria de motivación`,
    html: `
      <div style="font-family: -apple-system, sans-serif; max-width: 500px; margin: 0 auto; padding: 40px 20px; background: #0a0a0a; color: #fff; border-radius: 16px;">
        <h1 style="font-size: 24px; text-align: center;">🧠⚡ PARANO.IA</h1>
        <p style="font-size: 20px; text-align: center; color: #a78bfa;">${message}</p>
        <div style="text-align: center; margin-top: 30px;">
          <a href="${process.env.CLIENT_URL || 'http://localhost:5173'}" style="background: linear-gradient(135deg, #8b5cf6, #ec4899); color: white; padding: 14px 32px; border-radius: 12px; text-decoration: none; font-weight: bold;">
            Ver mi plan del día 🎯
          </a>
        </div>
      </div>
    `
  });
}
