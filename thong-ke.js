const amqp = require('amqplib');

const RABBIT_URL = process.env.RABBITMQ_URL || 'amqp://localhost';
const EXCHANGE = 'dang_ky_mon';
const QUEUE = 'q_thong_ke';

const siSoTheoMon = new Map();

async function main() {
  const conn = await amqp.connect(RABBIT_URL);
  const ch = await conn.createChannel();
  await ch.assertExchange(EXCHANGE, 'fanout', { durable: false });
  await ch.assertQueue(QUEUE, { durable: false });
  await ch.bindQueue(QUEUE, EXCHANGE, '');

  console.log('[Thống kê] Đang chờ thông báo đăng ký môn...');
  ch.consume(QUEUE, (msg) => {
    if (!msg) return;
    const tb = JSON.parse(msg.content.toString());

    const dsSV = siSoTheoMon.get(tb.maMon) || new Set();
    dsSV.add(tb.maSV);
    siSoTheoMon.set(tb.maMon, dsSV);

    const bangSiSo = Array.from(siSoTheoMon.entries())
      .map(([mon, svs]) => `${mon}: ${svs.size} SV`)
      .join(' | ');

    console.log(`[Thống kê] +${tb.maSV} vào ${tb.maMon} -> Sĩ số: ${bangSiSo} [Mã TB: ${tb.maThongBao}]`);
    ch.ack(msg);
  });
}

main().catch((err) => {
  console.error('Lỗi:', err.message);
  process.exit(1);
});
