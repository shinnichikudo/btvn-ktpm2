const amqp = require('amqplib');

const RABBIT_URL = process.env.RABBITMQ_URL || 'amqp://localhost';
const EXCHANGE = 'dang_ky_mon';
const QUEUE = process.argv[2] || 'q_thoi_khoa_bieu';

const tkbTheoSV = new Map();
const daXuLy = new Set();

async function main() {
  const conn = await amqp.connect(RABBIT_URL);
  const ch = await conn.createChannel();
  await ch.assertExchange(EXCHANGE, 'fanout', { durable: false });
  await ch.assertQueue(QUEUE, { durable: false });
  await ch.bindQueue(QUEUE, EXCHANGE, '');

  console.log('[Thời khóa biểu] Đang chờ thông báo đăng ký môn...');
  ch.consume(QUEUE, (msg) => {
    if (!msg) return;
    const tb = JSON.parse(msg.content.toString());

    const ds = tkbTheoSV.get(tb.maSV) || [];
    if (daXuLy.has(tb.maThongBao)) {
      console.log(
        `[TKB] Bỏ qua thông báo trùng ${tb.maThongBao} | Danh sách môn SV ${tb.maSV}: ${ds.join(', ')}`
      );
      ch.ack(msg);
      return;
    }

    daXuLy.add(tb.maThongBao);
    ds.push(`${tb.maMon} (${tb.soTinChi} TC)`);
    tkbTheoSV.set(tb.maSV, ds);

    console.log(
      `[TKB] Đã thêm ${tb.maMon} cho SV ${tb.maSV} | Danh sách môn: ${ds.join(', ')} [Mã TB: ${tb.maThongBao}]`
    );
    ch.ack(msg);
  });
}

main().catch((err) => {
  console.error('Lỗi:', err.message);
  process.exit(1);
});
