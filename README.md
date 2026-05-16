# PastLife AI 单体项目

PastLife AI 是一个 AI 前世身份娱乐生成产品。本项目采用单体架构，包含：

- `frontend`：Next.js + React + TypeScript 前端
- `backend`：FastAPI + SQLAlchemy 后端
- `docker-compose.yml`：本地一键启动依赖与服务

## 本地启动

### 前端

```bash
cd frontend
npm install
npm run dev
```

访问：`http://127.0.0.1:3000`

### 后端

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

接口文档：`http://127.0.0.1:8000/docs`

## 当前实现范围

- 首页、价格页、上传问答、生成预览、档案、故事详情、AI 聊天、会员中心
- 中英文切换入口与中文主文案
- FastAPI 单体后端接口
- 模拟 AI 生成任务、额度、档案与聊天数据
- 可后续替换为真实 OpenAI、对象存储与 Stripe 支付

## 重要约定

- 当前版本未接真实支付，支付和解锁为模拟接口。
- 当前版本未接真实 AI 图片/视频生成，使用稳定的模拟结果和远程占位图。
- 删除文件或档案类能力未开放，避免误删数据。
