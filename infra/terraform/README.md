# Terraform（GCP IaC）

> 狀態：**規劃階段**（M7 才落地，見 [tasks/M7-backend.md](../../tasks/M7-backend.md)）。demo 期唯一可能提前的是 Firebase Hosting（T-6.6，可先手動 console 建立，M7 再收編進 Terraform）。

## 目標結構

```
infra/terraform/
├── modules/
│   ├── project-services/     # API 啟用（run, sqladmin, identitytoolkit, storage…）
│   ├── identity-platform/    # CRM email/password + HUB email link
│   ├── hosting/              # Firebase Hosting ×2 site（crm / hub）
│   ├── run/                  # Cloud Run service（api）+ SA + 域名
│   ├── sql/                  # Cloud SQL PostgreSQL（dev: db-f1-micro）
│   ├── storage/              # buckets：signatures / contract-docs / photos
│   ├── secret-manager/       # DB 密碼、綠界金鑰
│   └── artifact-registry/    # docker images
├── envs/
│   ├── dev/                  # backend: gs://gymcrm-tfstate-dev
│   ├── staging/              # M8+
│   └── prod/                 # M8+
└── README.md
```

## 原則

1. 三環境同一套 modules、不同 tfvars；環境間唯一差異是規格與網域，**不是架構**。
2. state 存 GCS backend（每環境獨立 bucket），絕不入 git。
3. 手動 console 操作僅允許在 dev 試驗，成功後 24 小時內收編為 Terraform（記在 BOARD backlog）。
4. 資安強化（最小權限 IAM、VPC connector、CMEK、備份策略）為 staging 前置條件，dev 期不阻塞。

## Bootstrap（M7 T-7.1 時執行並補完本節）

1. 建 GCP project `gymcrm-dev`＋billing。
2. 手動建 state bucket `gymcrm-tfstate-dev`（唯一允許的手動資源）。
3. `cd envs/dev && terraform init && terraform plan`。
