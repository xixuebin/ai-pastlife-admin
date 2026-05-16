import PastLifePrototype from "@/components/pastlife-prototype";

// 渲染原型生成入口页，默认进入上传照片步骤。
export default function GeneratePage() {
  return <PastLifePrototype initialPage="upload" />;
}
