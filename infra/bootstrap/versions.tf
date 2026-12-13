# One-off stack, applied by hand from a laptop: everything CI needs before it can
# authenticate by OIDC (the trust on GCP and Vercel, the GitHub environments and
# variables). See docs/deployment.md, "CI/CD".
terraform {
  required_version = ">= 1.11"

  required_providers {
    google = {
      source  = "hashicorp/google"
      version = "~> 8.12"
    }
    vercel = {
      source  = "vercel/vercel"
      version = "~> 5.31"
    }
    github = {
      source  = "integrations/github"
      version = "~> 6.13"
    }
  }

  # The first apply keeps its state locally, since the bucket doesn't exist yet.
  # Then uncomment this block, set the bucket, and run `terraform init -migrate-state`.
  # backend "gcs" {
  #   bucket = "<state_bucket_name>"
  #   prefix = "truco-js/bootstrap"
  # }
}

# Credentials: `gcloud auth application-default login`.
provider "google" {
  project = var.gcp_project_id
  region  = var.gcp_region
}

# Credentials: VERCEL_API_TOKEN, a personal token. Only this stack needs one, because
# Vercel's API refuses to manage OIDC policies with an OIDC-exchanged token. Delete
# the token after the apply.
provider "vercel" {
  team = var.vercel_team_id
}

# Credentials: GITHUB_TOKEN="$(gh auth token)".
provider "github" {
  owner = local.github_owner
}

locals {
  github_owner = split("/", var.github_repository)[0]
  github_repo  = split("/", var.github_repository)[1]

  # GitHub environments. The OIDC token of a job names its environment, and every
  # trust below (GCP and Vercel) matches on it, so each job only gets what its
  # environment allows.
  env_preview    = "preview"    # Vercel preview deployments (pull requests)
  env_production = "production" # Vercel production deployments (main only)
  env_infra_plan = "infra-plan" # terraform plan of infra/vercel (main only)
  env_infra      = "infra"      # terraform apply of infra/vercel (main only, needs approval)
}
