services:

  web-api:
    build:
      context: ./API/web-api/spruce-doctor
      dockerfile: Dockerfile

    container_name: spruce-web-api

    ports:
      - "8080:8080"

    depends_on:
      expression-tree:
        condition: service_started
      task-db:
        condition: service_healthy

    environment:
      GOOGLE_CLOUD_PROJECT_ID: ${GOOGLE_CLOUD_PROJECT_ID}
      GOOGLE_APPLICATION_CREDENTIALS: /run/secrets/gee-key

      EARTH_ENGINE_BASE_URL: ${EARTH_ENGINE_BASE_URL}
      CLOUD_PLATFORM_SCOPE: ${CLOUD_PLATFORM_SCOPE}

      NDMI_BUILDER_URL: http://expression-tree:3001/ndmi
      NDVI_BUILDER_URL: http://expression-tree:3001/ndvi
      PRI_BUILDER_URL: http://expression-tree:3001/pri
      CI_RED_EDGE_BUILDER_URL: http://expression-tree:3001/ci-red-edge

      ANALYSIS_STORAGE_PATH: /app/volume

      DB_URL: jdbc:postgresql://task-db:5432/spruce_doctor
      DB_USERNAME: spruce_user
      DB_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD must be set}

      MAX_PAGE_SIZE: ${MAX_PAGE_SIZE}

    volumes:
      - ./API/volume:/app/volume
      - ./API/key_server_account.json:/run/secrets/gee-key:ro

    networks:
      - spruce-network

    restart: unless-stopped


  expression-tree:
    build:
      context: ./API/expression-tree-builder
      dockerfile: Dockerfile

    container_name: spruce-expression-tree

    expose:
      - "3001"

    environment:
      GOOGLE_CLOUD_PROJECT_ID: ${GOOGLE_CLOUD_PROJECT_ID}
      GOOGLE_APPLICATION_CREDENTIALS: /run/secrets/gee-key

    volumes:
      - ./API/key_server_account.json:/run/secrets/gee-key:ro

    networks:
      - spruce-network

    restart: unless-stopped


  task-db:
    build:
      context: ./API/task-db
      dockerfile: Dockerfile

    container_name: spruce-task-db

    environment:
      POSTGRES_DB: spruce_doctor
      POSTGRES_USER: spruce_user
      POSTGRES_PASSWORD: ${DB_PASSWORD:?DB_PASSWORD must be set}

    volumes:
      - task_db_data:/var/lib/postgresql/data

    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U spruce_user -d spruce_doctor"]
      interval: 5s
      timeout: 5s
      retries: 10

    networks:
      - spruce-network

    restart: unless-stopped

  frontend:
    build:
      context: ./frontend/frontend
      dockerfile: Dockerfile

    container_name: spruce-frontend

    environment:
      VITE_PAGE_SIZE: ${MAX_PAGE_SIZE}
      VITE_API_BASE_URL: ${API_BASE_URL}

    ports:
      - "5173:5173"

    depends_on:
      - web-api

    networks:
      - spruce-network

    restart: unless-stopped

volumes:
  task_db_data:


networks:
  spruce-network:
    driver: bridge

