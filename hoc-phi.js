const amqp = require('amqplib');

const RABBIT_URL = process.env.RABBITMQ_URL || 'amqp://localhost';
const EXCHANGE = 'dang_ky_mon';
const QUEUE = process.argv[2] || 'q_hoc_phi';
const DON_GIA = 500000; // 500.000 VND / tin chi

const tongTheoSV = new Map();
const daXuLy = new Set();

async function main() {
  const conn = await amqp.connect(RABBIT_URL);
  const ch = await conn.createChannel();
  await ch.assertExchange(EXCHANGE, 'fanout', { durable: false });
  await ch.assertQueue(QUEUE, { durable: false });
  await ch.bindQueue(QUEUE, EXCHANGE, '');

  console.log(`[Học phí] Đang chờ thông báo (đơn giá ${DON_GIA.toLocaleString('vi-VN')} VNĐ/TC)...`);
  ch.consume(QUEUE, (msg) => {
    if (!msg) return;
    const tb = JSON.parse(msg.content.toString());

    if (daXuLy.has(tb.maThongBao)) {
      const tongCu = tongTheoSV.get(tb.maSV) || 0;
      console.log(
        `[Học phí] Bỏ qua thông báo trùng ${tb.maThongBao} | SV ${tb.maSV} tổng tiền vẫn là: ${tongCu.toLocaleString('vi-VN')} VNĐ`
      );
      ch.ack(msg);
      return;
    }

    daXuLy.add(tb.maThongBao);
    const tienMon = tb.soTinChi * DON_GIA;
    const tongMoi = (tongTheoSV.get(tb.maSV) || 0) + tienMon;
    tongTheoSV.set(tb.maSV, tongMoi);

    console.log(
      `[Học phí] SV ${tb.maSV} | Môn ${tb.maMon}: ${tb.soTinChi} × ${DON_GIA.toLocaleString('vi-VN')} = ${tienMon.toLocaleString('vi-VN')} VNĐ | Tổng tiền: ${tongMoi.toLocaleString('vi-VN')} VNĐ [Mã TB: ${tb.maThongBao}]`
    );
    ch.ack(msg);
  });
}

main().catch((err) => {
  console.error('Lỗi:', err.message);
  process.exit(1);
});
