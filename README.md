# Tổng hợp văn bản + Tóm tắt AI (SMMRY)

Công cụ tự động tổng hợp và tóm tắt nội dung từ nhiều file .docx, tích hợp SMMRY API.

## 🚀 Tính năng

- 📁 Kéo thả nhiều file .docx cùng lúc
- 🔍 Tự động phân tích cấu trúc văn bản (theo mục I, II, 1, 2, a, b...)
- 🤖 Tóm tắt nội dung bằng AI (SMMRY) - giảm trùng lặp khi tổng hợp hàng trăm văn bản
- ✏️ Chỉnh sửa trực tiếp trên bảng kết quả
- 📤 Xuất ra file Word với đầy đủ tóm tắt và nội dung gốc

## 🔧 Cài đặt trên Netlify

1. Fork repository này về GitHub
2. Đăng nhập Netlify, chọn "New site from Git"
3. Chọn repository vừa fork
4. Trong **Environment variables**, thêm:
   - Key: `SMMRY_API_KEY`
   - Value: API key của bạn (đăng ký tại https://smmry.com/register)
5. Deploy

## 📝 Sử dụng

1. Truy cập URL Netlify cung cấp
2. Kéo thả file .docx vào vùng tải lên
3. Chọn "Tổng hợp & Tóm tắt (SMMRY)" hoặc "Tổng hợp gốc"
4. Xem kết quả, chỉnh sửa nếu cần
5. Xuất file Word

## 🔑 Đăng ký API key SMMRY

1. Truy cập https://smmry.com/register
2. Đăng ký tài khoản (miễn phí 100 request/ngày)
3. Copy API key từ dashboard
4. Thêm vào Environment Variables trên Netlify

## 📧 Liên hệ

anhthacgian@gmail.com