const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const amqp = require('amqplib');

const RABBIT_URL = process.env.RABBITMQ_URL || 'amqp://localhost';
const EXCHANGE = 'dang_ky_mon';
const HISTORY_FILE = path.join(__dirname, 'lich-su.json');

function docLichSu() {
  if (!fs.existsSync(HISTORY_FILE)) return [];
  return JSON.parse(fs.readFileSync(HISTORY_FILE, 'utf8'));
}

function luuLichSu(ds) {
  fs.writeFileSync(HISTORY_FILE, JSON.stringify(ds, null, 2), 'utf8');
}

async function guiThongBao(thongBao) {
  const conn = await amqp.connect(RABBIT_URL);
  const ch = await conn.createChannel();
  await ch.assertExchange(EXCHANGE, 'fanout', { durable: false });

  ch.publish(EXCHANGE, '', Buffer.from(JSON.stringify(thongBao)));
  console.log('Đã gửi thông báo:', thongBao);

  setTimeout(async () => {
    await ch.close();
    await conn.close();
  }, 200);
}

async function main() {
  const args = process.argv.slice(2);
  const cmd = args[0];

  if (!cmd) {
    console.log('Cách dùng:');
    console.log('  Gửi mới : node dang-ky.js <maSV> <maMon> <soTinChi>');
    console.log('  Gửi lại : node dang-ky.js gui-lai [maThongBao]');
    console.log('  Lịch sử : node dang-ky.js lich-su');
    return;
  }

  const lichSu = docLichSu();

  if (cmd === 'lich-su') {
    console.log('Danh sách thông báo đã gửi:', lichSu);
    return;
  }

  if (cmd === 'gui-lai') {
    const maTB = args[1];
    const cu = maTB
      ? lichSu.find((x) => x.maThongBao === maTB)
      : lichSu[lichSu.length - 1];

    if (!cu) {
      console.error('Không tìm thấy thông báo cũ để gửi lại.');
      process.exit(1);
    }
    console.log('Đang gửi lại thông báo cũ...');
    await guiThongBao(cu);
    return;
  }

  const [maSV, maMon, soTinChiRaw] = args;
  const soTinChi = Number(soTinChiRaw);
  if (!maSV || !maMon || !Number.isFinite(soTinChi) || soTinChi <= 0) {
    console.error('Thiếu hoặc sai tham số. VD: node dang-ky.js SV01 INT101 3');
    process.exit(1);
  }

  const thongBao = {
    maThongBao: crypto.randomUUID().slice(0, 8),
    maSV,
    maMon,
    soTinChi,
  };

  lichSu.push(thongBao);
  luuLichSu(lichSu);
  await guiThongBao(thongBao);
}

main().catch((err) => {
  console.error('Lỗi:', err.message);
  process.exit(1);
});
