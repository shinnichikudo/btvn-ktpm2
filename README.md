# Trả lời câu hỏi – Thông báo đăng ký môn (RabbitMQ)

## Câu 1: Đăng ký 1 môn: Email, Học phí, Thời khóa biểu có đều nhận được thông báo không?
Có. Chương trình `dang-ky.js` gửi thông báo lên `fanout` exchange (`dang_ky_mon`), còn `email.js`, `hoc-phi.js` và `thoi-khoa-bieu.js` mỗi chương trình đều tạo một hàng đợi riêng (`q_email`, `q_hoc_phi`, `q_thoi_khoa_bieu`) và bind vào exchange này, nên khi đăng ký 1 môn cả 3 chương trình đều nhận được bản sao của cùng thông báo đó.

## Câu 2: Nếu cả 3 chương trình cùng đọc một hàng đợi thì chuyện gì xảy ra? Vì sao?
Mỗi thông báo sẽ chỉ được **1 trong 3** chương trình nhận (RabbitMQ phân phối luân phiên kiểu round-robin), khiến 2 chương trình còn lại bị thiếu thông báo. Nguyên nhân là trong một hàng đợi (queue), mỗi message chỉ được giao cho tối đa một consumer xử lý rồi bị xóa khỏi hàng đợi sau khi xác nhận (`ack`).

## Câu 3: Tắt Học phí, đăng ký 5 môn rồi bật lại: Học phí có nhận đủ 5 không? Nếu mất thì sửa thế nào?
Với code hiện tại (nếu đã từng bật `hoc-phi.js` trước đó để tạo hàng đợi đặt tên cố định `q_hoc_phi`), khi tắt `hoc-phi.js` rồi đăng ký 5 môn, hàng đợi vẫn tồn tại trong RabbitMQ và giữ 5 thông báo nên khi bật lại vẫn nhận đủ 5 (miễn là RabbitMQ không bị tắt). Nếu trường hợp bị mất (ví dụ dùng hàng đợi `exclusive: true`/`autoDelete: true`, chưa bật `hoc-phi.js` lần nào trước khi gửi, hoặc RabbitMQ bị khởi động lại vì đang để `durable: false`), cách sửa là khai báo exchange và hàng đợi có tên cố định với `durable: true`, gửi message với `persistent: true`, và đảm bảo hàng đợi được tạo/bind sẵn trước khi gửi.

## Câu 4: Muốn thêm chương trình Thống kê sĩ số từng môn, có phải sửa chương trình Đăng ký không?
Không. Chương trình `dang-ky.js` chỉ gửi thông báo vào exchange `dang_ky_mon` và không phụ thuộc vào số lượng hay danh sách chương trình nhận. Chỉ cần viết thêm chương trình Thống kê sĩ số mới, tạo hàng đợi riêng cho nó và `bindQueue` vào exchange `dang_ky_mon` là tự động nhận được thông báo.

## Câu 5: Một thông báo bị gửi 2 lần: học phí có bị cộng 2 lần không? Sửa thế nào?
Nếu không kiểm tra trùng lặp (hoặc khi tắt bật lại làm mất dữ liệu trong RAM) thì học phí sẽ bị cộng 2 lần. Trong `hoc-phi.js` hiện tại đã kiểm tra mã riêng `maThongBao` bằng `Set` (`daXuLy`), nên khi gửi lại cùng thông báo cũ thì chương trình nhận ra mã trùng, bỏ qua và không cộng thêm tiền; để đảm bảo không bị cộng trùng ngay cả khi khởi động lại chương trình, cần lưu các `maThongBao` đã xử lý xuống file hoặc cơ sở dữ liệu thay vì chỉ lưu trong RAM.
