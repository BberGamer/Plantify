# Plantify

Plantify giúp người dùng quản lý vườn cây, nhận diện cây và gợi ý bệnh qua ảnh, lập lịch chăm sóc và theo dõi điều trị.

## App hoạt động thế nào?

1. **Quét ảnh.** MobileCLIP kiểm tra cây hoặc lá có phải chủ thể của ảnh. YOLO26m phân loại ảnh đạt yêu cầu, rồi backend đối chiếu nhãn với danh mục cây và bệnh. Kết quả đủ tin cậy được lưu vào lịch sử. Nếu chưa đủ, app hướng dẫn chụp lại.
2. **Quản lý vườn.** Thêm cây từ danh mục, từ kết quả quét hoặc nhập tay. Có thể thêm nhiều cây cùng loài, mỗi cây có tên riêng trong vườn.
3. **Chăm sóc.** Tạo lịch thủ công hoặc xem trước lịch theo tài liệu DOCX rồi áp dụng cho cây. App theo dõi từng lần hoàn thành trong chu kỳ chăm sóc.
4. **Điều trị.** Chỉ gợi ý bệnh có độ tin cậy từ 60% mới cho phép tạo phác đồ và lịch điều trị. Xem trước phác đồ, chọn cây cùng loài trong vườn rồi bắt đầu lịch. App làm nổi bật bước tiếp theo, tạm dừng lịch chăm sóc trong đợt điều trị và khôi phục khi kết thúc.

Trang chủ hiển thị thời tiết theo tỉnh hoặc thành phố qua OpenWeather. App còn có nhắc việc, chat AI, góp ý kết quả quét và ví nạp qua SePay để mua VIP.

| Vai trò | Chức năng chính |
| --- | --- |
| Customer | Quản lý vườn, quét ảnh, chăm sóc và điều trị |
| Manager | Quản lý danh mục cây, bệnh, nhãn AI, phác đồ và góp ý chẩn đoán |
| Admin | Quản lý tài khoản, giao dịch, gói VIP và phản hồi tài chính |

**Free** có tối đa 3 cây đang hoạt động trong vườn, 5 cây yêu thích và 5 lượt quét dùng chung cho nhận diện và chẩn đoán. Lượt quét chỉ bị trừ khi kết quả được lưu thành công. **VIP** bỏ các giới hạn này và mở thêm tính năng tạo lịch chăm sóc tự động, lập lịch điều trị và gửi góp ý chẩn đoán.

## Cấu trúc dự án

| Thư mục | Thành phần |
| --- | --- |
| `mobile/` | Ứng dụng React Native và Expo |
| `web/` | Website quản trị React và Vite |
| `backend/` | REST API Node.js, Express và MongoDB qua Mongoose |
| `inference/` | Dịch vụ xử lý ảnh Python, FastAPI, MobileCLIP và YOLO |

## Chạy local

Dùng Node.js 22.13 trở lên trong nhánh 22.x và MongoDB hỗ trợ transaction, chẳng hạn Atlas hoặc replica set. Tạo `backend/.env` từ [file mẫu](backend/.env.example) và cấu hình `MONGO_URI`, `JWT_SECRET`. Cấu hình thêm AI, OpenWeather, email, Firebase hoặc SePay theo tính năng cần chạy.

Từ thư mục gốc, cài các gói phụ thuộc rồi chạy mỗi dịch vụ ở một terminal riêng.

```powershell
npm --prefix backend ci
npm --prefix mobile ci
npm --prefix web ci
```

| Dịch vụ | Lệnh |
| --- | --- |
| Backend ở cổng 5000 | `npm --prefix backend run dev` |
| Expo trên trình duyệt | `npm --prefix mobile run web` |
| Expo trên Android | `npm --prefix mobile run android` |
| Web quản trị tại `http://localhost:5173/web/login` | `npm --prefix web run dev` |

Khi chạy trên điện thoại thật, đặt `EXPO_PUBLIC_API_URL=http://<IP-máy-chạy-backend>:5000/api/v1` trong `mobile/.env`. Nếu web quản trị dùng backend khác địa chỉ mặc định, đặt `VITE_API_URL` theo [file mẫu](web/.env.example).

### Chạy nhận diện và chẩn đoán

Đặt bundle YOLO26m của dự án vào `inference/model/`. Từ thư mục gốc, chạy các lệnh PowerShell sau để cài các gói Python, tải MobileCLIP và khởi động inference ở cổng 8001.

```powershell
py -m venv inference/.venv
.\inference\.venv\Scripts\python.exe -m pip install -r inference/requirements.txt
.\inference\.venv\Scripts\python.exe -c "from huggingface_hub import snapshot_download; snapshot_download('timm/MobileCLIP2-S0-OpenCLIP', revision='095906d28bf54d7584dc411e8ffe448f34289e05', allow_patterns=['open_clip_model.safetensors','open_clip_config.json'], local_dir='inference/input_guard_model')"
.\inference\.venv\Scripts\python.exe -m inference
```

Backend dùng `DIAGNOSIS_INFERENCE_URL=http://127.0.0.1:8001` khi cả hai chạy trên cùng máy. Kết quả quét chỉ mang tính tham khảo.

## Kiểm tra hiện tại

Mở `http://localhost:5000/health` để kiểm tra backend và `http://127.0.0.1:8001/health` để kiểm tra inference đã nạp model. Chạy `npm --prefix web run build` để kiểm tra bản build web.
