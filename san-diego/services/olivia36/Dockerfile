FROM olivia-v3-olivia-v3
WORKDIR /app
COPY runtime/ app/
COPY gateway.py app/o7digitalgroup_gateway.py
COPY site.md /app/o7digitalgroup.md
ENV CHAT_SYSTEM_INSTRUCTIONS_FILE=/app/o7digitalgroup.md PYTHONDONTWRITEBYTECODE=1
EXPOSE 8093
CMD ["uvicorn", "app.o7digitalgroup_gateway:app", "--host", "0.0.0.0", "--port", "8093", "--workers", "1", "--no-access-log"]
