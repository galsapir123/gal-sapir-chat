FROM node:24-alpine AS frontend
WORKDIR /build
COPY Frontend/package*.json ./
RUN npm ci
COPY Frontend/ ./
RUN npm run build

FROM python:3.12-slim
WORKDIR /project/Backend
COPY Backend/requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt
COPY Backend/app/ ./app/
COPY --from=frontend /build/dist/ /project/Frontend/dist/
RUN useradd --create-home appuser
USER appuser
EXPOSE 8000
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
