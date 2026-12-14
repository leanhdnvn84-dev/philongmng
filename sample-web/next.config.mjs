/** @type {import('next').NextConfig} */
// Xuất ra thư mục out/ dạng tĩnh: không cần máy chủ, có thể đưa lên bất kỳ hosting tĩnh nào.
const nextConfig = {
  output: 'export',
  images: { unoptimized: true },
  trailingSlash: true,
};

export default nextConfig;
