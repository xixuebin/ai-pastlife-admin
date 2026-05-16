import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PastLife AI",
  description: "电影级前世身份生成器"
};

// 渲染全局布局并挂载统一导航。
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
      </body>
    </html>
  );
}
