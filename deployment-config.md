# PastLife AI 线上部署环境配置文档

生成时间：2026-05-02 16:12
服务器：8.219.165.167

---

## 一、服务器信息

### 服务器配置
- **IP地址**：`8.219.165.167`
- **SSH登录**：`root / Ryxt@ryxt`
- **操作系统**：Linux (Alibaba Cloud)
- **容器引擎**：Podman 4.9.4

### 项目路径
- **项目根目录**：`/opt/pastlife-v7/`
- **后端代码**：`/opt/pastlife-v7/backend/`
- **前端代码**：`/opt/pastlife-v7/frontend/`
- **旧版本备份**：`/opt/pastlife-v7/backend-old/`

---

## 二、Pod编排配置

### Pod名称
- **当前Pod**：`pastlife-pod-20260501191307`
- **状态**：Running（运行21小时）
- **容器数量**：5个

### 端口映射
| 服务 | 容器端口 | 外部端口 | 说明 |
|------|---------|---------|------|
| 前端 | 3000 | 3000 | Next.js Web服务 |
| 后端 | 8000 | 8000 | FastAPI API服务 |

### 网络配置
- **网络模式**：Podman网络（podman）
- **共享命名空间**：uts, ipc, net
- **主机网络**：false（隔离模式）

---

## 三、容器配置

### 3.1 前端容器（pastlife-frontend-v15）

**基本信息：**
- 容器名称：`pastlife-frontend-v15`
- 镜像：`localhost/pastlife-frontend:v15`
- 镜像ID：`3c18f88676f0`
- 创建时间：7 minutes ago
- 状态：Up 6 minutes

**技术栈：**
- Node.js：20-alpine
- Next.js：生产模式（standalone）
- 构建参数：`NEXT_PUBLIC_API_BASE_URL=http://8.219.165.167:8000`

**Dockerfile：**
```dockerfile
FROM node:20-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json* ./
RUN npm install

FROM node:20-alpine AS builder
WORKDIR /app
ARG NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/.next/standalone ./
COPY --from=builder /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
EXPOSE 3000
CMD ["node", "server.js"]
```

**启动命令示例：**
```bash
podman run -d \
  --name pastlife-frontend-v15 \
  --pod pastlife-pod-20260501191307 \
  localhost/pastlife-frontend:v15
```

**构建命令：**
```bash
cd /opt/pastlife-v7/frontend
podman build --no-cache \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://8.219.165.167:8000 \
  -t localhost/pastlife-frontend:v15 \
  .
```

---

### 3.2 后端容器（pastlife-backend-v11）

**基本信息：**
- 容器名称：`pastlife-backend-v11`
- 镜像：`localhost/pastlife-backend:v11`
- 镜像ID：`1431feb81107`
- 创建时间：3 hours ago
- 状态：Up 3 hours

**技术栈：**
- Python：3.12-slim
- FastAPI：生产模式
- Uvicorn：ASGI服务器

**Dockerfile：**
```dockerfile
FROM python:3.12-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**启动命令示例：**
```bash
podman run -d \
  --name pastlife-backend-v11 \
  --pod pastlife-pod-20260501191307 \
  -e DATABASE_URL=postgresql://pastlife:pastlife@pastlife-postgres-20260501191307:5432/pastlife \
  -e REDIS_URL=redis://pastlife-redis-20260501191307:6379 \
  localhost/pastlife-backend:v11
```

**环境变量（运行时注入）：**
- 数据库连接：通过容器间网络访问
- Redis连接：通过容器间网络访问
- 其他配置：从`.env`文件读取

---

### 3.3 数据库容器（pastlife-postgres-20260501191307）

**基本信息：**
- 容器名称：`pastlife-postgres-20260501191307`
- 镜像：`docker.io/library/postgres:16-alpine`
- 状态：Up 21 hours

**环境变量：**
```bash
POSTGRES_DB=pastlife
POSTGRES_USER=pastlife
POSTGRES_PASSWORD=pastlife
PGDATA=/var/lib/postgresql/data
```

**连接信息：**
- **数据库名称**：`pastlife`
- **用户名**：`pastlife`
- **密码**：`pastlife`
- **端口**：5432（容器内部）
- **连接URL**：`postgresql://pastlife:pastlife@pastlife-postgres-20260501191307:5432/pastlife`

---

### 3.4 Redis容器（pastlife-redis-20260501191307）

**基本信息：**
- 容器名称：`pastlife-redis-20260501191307`
- 镜像：`docker.io/library/redis:7-alpine`
- 状态：Up 21 hours

**连接信息：**
- **端口**：6379（容器内部）
- **连接URL**：`redis://pastlife-redis-20260501191307:6379`

---

## 四、后端配置文件

### `/opt/pastlife-v7/backend/.env`

```bash
# 安全配置
JWT_SECRET=replace-with-secure-random-secret

# OSS 上传配置：ai-product-bucket 位于新加坡地域
OSS_ACCESS_KEY_ID=replace-with-oss-access-key-id
OSS_ACCESS_KEY_SECRET=replace-with-oss-access-key-secret
OSS_ENDPOINT=oss-ap-southeast-1.aliyuncs.com
OSS_BUCKET=ai-product-bucket
OSS_PUBLIC_BASE_URL=
UPLOAD_MAX_BYTES=10485760

# AI配置
AI_PROVIDER=dashscope
DASHSCOPE_MODEL=qwen-turbo
DASHSCOPE_API_KEY=replace-with-dashscope-api-key
DASHSCOPE_BASE_URL=https://dashscope.aliyuncs.com/compatible-mode/v1

# 前端URL
FRONTEND_URL=http://8.219.165.167:3000
```

**注意：** 数据库和Redis连接通过容器间网络访问，不在`.env`中配置。

---

## 五、镜像版本历史

### 前端镜像版本
| 版本 | 镜像ID | 创建时间 | 说明 |
|------|--------|---------|------|
| v15 | 3c18f88676f0 | 7 min | 最新版本，档案显示修复 |
| v14 | 3a0adf8107aa | 38 min | API地址修复 |
| v13 | 5032cea94253 | 44 min | 测试版本 |
| v12 | ebefc308b682 | 47 min | 测试版本 |
| v11 | f7392c6eee9f | 2 hours | 测试版本 |

### 后端镜像版本
| 版本 | 镜像ID | 创建时间 | 说明 |
|------|--------|---------|------|
| v11 | 1431feb81107 | 3 hours | 当前版本，额度系统 |
| v9 | c15f1af16755 | 3 hours | 旧版本 |
| v10 | c15f1af16755 | 3 hours | 与v9相同 |

---

## 六、访问地址

### 外部访问
- **前端地址**：http://8.219.165.167:3000
- **API地址**：http://8.219.165.167:8000
- **健康检查**：http://8.219.165.167:8000/api/health

### API端点
- 登录：`POST /api/auth/login/email`
- 注册：`POST /api/auth/register`
- 会员工作台：`GET /api/membership/overview`
- 生成任务：`POST /api/generate`
- 对话：`POST /api/chat`
- 档案：`GET /api/archives`

---

## 七、常用运维命令

### 查看服务状态
```bash
podman ps -a --pod
podman pod ls
```

### 查看容器日志
```bash
podman logs pastlife-frontend-v15
podman logs pastlife-backend-v11
podman logs pastlife-postgres-20260501191307
```

### 重启服务
```bash
# 重启前端
podman restart pastlife-frontend-v15

# 重启后端
podman restart pastlife-backend-v11
```

### 更新部署
```bash
# 1. 构建新镜像
cd /opt/pastlife-v7/frontend
podman build --no-cache \
  --build-arg NEXT_PUBLIC_API_BASE_URL=http://8.219.165.167:8000 \
  -t localhost/pastlife-frontend:v16 .

# 2. 停止旧容器
podman stop pastlife-frontend-v15
podman rm pastlife-frontend-v15

# 3. 启动新容器
podman run -d \
  --name pastlife-frontend-v16 \
  --pod pastlife-pod-20260501191307 \
  localhost/pastlife-frontend:v16
```

### 数据库备份
```bash
podman exec pastlife-postgres-20260501191307 \
  pg_dump -U pastlife pastlife > backup.sql
```

---

## 八、关键配置要点

### Next.js部署注意事项
1. **环境变量注入时机**：`NEXT_PUBLIC_*` 必须在构建时注入，运行时无法修改
2. **构建参数**：使用 `--build-arg NEXT_PUBLIC_API_BASE_URL=外网地址`
3. **避免缓存**：修改API地址后需用 `--no-cache` 强制重建
4. **验证构建**：检查打包后的JS文件是否包含正确的环境变量

### 容器间网络
- Pod内容器共享网络命名空间
- 容器间通过容器名访问（如 `pastlife-postgres-20260501191307:5432`）
- 外部无法直接访问容器内部端口（只能通过Pod端口映射）

### 数据持久化
- PostgreSQL数据：容器内部 `/var/lib/postgresql/data`
- Redis数据：容器内部（无持久化配置）
- OSS对象存储：阿里云OSS（新加坡地域）

---

## 九、监控与诊断

### 健康检查
```bash
curl http://8.219.165.167:8000/api/health
# 返回：{"status":"ok","message":"服务运行正常"}
```

### 容器资源监控
```bash
podman stats
```

### 网络诊断
```bash
# 测试前端
curl -I http://8.219.165.167:3000

# 测试后端
curl -I http://8.219.165.167:8000

# 测试数据库连接（容器内部）
podman exec pastlife-backend-v11 \
  curl -s http://pastlife-postgres-20260501191307:5432
```

---

## 十、故障排查流程

1. **检查容器状态**：`podman ps -a --pod`
2. **检查Pod状态**：`podman pod ls`
3. **检查日志**：`podman logs <容器名>`
4. **检查网络**：`curl` 测试端口连通性
5. **检查数据库**：`podman exec` 连接数据库
6. **检查Redis**：`podman exec pastlife-redis-20260501191307 redis-cli ping`

---

## 附录：容器完整列表

| 容器名称 | 状态 | 镜像 | Pod |
|---------|------|------|-----|
| pastlife-frontend-v15 | Up 6 min | localhost/pastlife-frontend:v15 | pastlife-pod-20260501191307 |
| pastlife-backend-v11 | Up 3 hours | localhost/pastlife-backend:v11 | pastlife-pod-20260501191307 |
| pastlife-postgres-20260501191307 | Up 21 hours | postgres:16-alpine | pastlife-pod-20260501191307 |
| pastlife-redis-20260501191307 | Up 21 hours | redis:7-alpine | pastlife-pod-20260501191307 |
| 3140124b3a64-infra | Up 21 hours | podman-pause:4.9.4 | pastlife-pod-20260501191307 |

---

**文档版本**：1.0
**最后更新**：2026-05-02 16:12
**维护者**：OpenClaw Agent
