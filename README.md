# Tính Thuế Việt Nam

Web app công khai, miễn phí, giúp người dân Việt Nam tra cứu và tính số thuế phải nộp theo quy định hiện hành (năm 2026). Không cần đăng nhập.

## Tính năng

- **Thuế TNCN từ tiền lương, tiền công**: biểu lũy tiến 5 bậc, giảm trừ gia cảnh, bảo hiểm bắt buộc, theo tháng hoặc theo năm.
- **Hoàn thuế TNCN**: quyết toán cả năm, so số thuế phải nộp với số đã tạm nộp/khấu trừ để ra số được hoàn hoặc phải nộp thêm (dùng chung logic với máy tính TNCN).
- **Thuế hộ kinh doanh, cá nhân kinh doanh**: thuế GTGT + TNCN theo ngành nghề, ngưỡng doanh thu 1 tỷ đồng/năm.
- **Thuế sử dụng đất phi nông nghiệp**: đất ở lũy tiến 3 bậc theo hạn mức, chung cư, đất kinh doanh.
- **Lệ phí trước bạ**: xe máy, ô tô, nhà đất.
- **Thuế TNDN**: 15% / 17% / 20%, miễn thuế, giảm 30%, ưu đãi.
- **Tra cứu**: biểu thuế, giảm trừ, hạn nộp, tiền chậm nộp, mức phạt, link nguồn chính thức.
- Hiển thị cách tính từng bước, ví dụ mẫu, lưu kết quả (trên trình duyệt), in / xuất PDF, chia sẻ link kết quả.

## Chạy dự án

```bash
npm install
npm run dev      # chạy máy chủ phát triển
npm run build    # build bản production vào thư mục dist/
npm run preview  # xem thử bản build
npm test         # chạy unit test
npm run lint     # kiểm tra mã nguồn
```

## Cập nhật khi luật thay đổi

Mọi thuế suất, mức giảm trừ, hạn mức, tỷ lệ %, nguồn pháp lý và ngày cập nhật nằm trong **một file duy nhất**: `src/config/taxConfig.json`. Sửa file này (và `meta.updatedAt`), chạy `npm test` rồi build lại. Các ví dụ tính tay trong `src/lib/calc.test.js` cần cập nhật theo số liệu mới.

Số phiên bản hiển thị ở footer lấy từ `src/version.js`.

## Cấu trúc

- `src/config/taxConfig.json` — toàn bộ số liệu thuế và nguồn.
- `src/lib/calc.js` — công thức tính (hàm thuần, có unit test).
- `src/lib/share.js` — link chia sẻ và lưu kết quả vào localStorage.
- `src/pages/` — các trang tính thuế và tra cứu.

## Triển khai

Ứng dụng tĩnh (Vite), triển khai trên Vercel; `vercel.json` chuyển mọi đường dẫn về `index.html`. Khi đổi tên miền, sửa URL trong `index.html`, `public/robots.txt`, `public/sitemap.xml`.

## Miễn trừ trách nhiệm

Kết quả chỉ mang tính tham khảo. Số thuế chính thức do cơ quan thuế xác định; hãy đối chiếu với cơ quan thuế (gdt.gov.vn) trước khi kê khai, nộp thuế.

© 2026 VH Phước. Mọi nội dung thuộc về VH Phước.
