const amqp = require('amqplib');

const RABBIT_URL = process.env.RABBITMQ_URL || 'amqp://localhost';
const EXCHANGE = 'dang_ky_mon';
const QUEUE = process.argv[2] || 'q_email';

async function main() {
  const conn = await amqp.connect(RABBIT_URL);
  const ch = await conn.createChannel();
  await ch.assertExchange(EXCHANGE, 'fanout', { durable: false });
  await ch.assertQueue(QUEUE, { durable: false });
  await ch.bindQueue(QUEUE, EXCHANGE, '');

  console.log('[Email] Đang chờ thông báo đăng ký môn...');
  ch.consume(QUEUE, (msg) => {
    if (!msg) return;
    const tb = JSON.parse(msg.content.toString());
    console.log(
      `Đã gửi email cho SV ${tb.maSV} (môn ${tb.maMon}, ${tb.soTinChi} tín chỉ) [Mã TB: ${tb.maThongBao}]`
    );
    ch.ack(msg);
  });
}

main().catch((err) => {
  console.error('Lỗi:', err.message);
  process.exit(1);
});
