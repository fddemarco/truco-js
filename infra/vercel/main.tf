# The Vercel project's settings, applied by .github/workflows/infra.yml from main.
# Build settings (services, rewrites, headers) stay in vercel.json; app secrets
# (DATABASE_URL, STATE_KEY, ACCESS_PASSWORD) stay out of Terraform so they never
# reach its state. See docs/deployment.md, "CI/CD".
terraform {
  required_version = ">= 1.11"

  required_providers {
    vercel = {
      source  = "vercel/vercel"
      version = "~> 5.31"
    }
  }

  # bucket comes from -backend-config (vars.TF_STATE_BUCKET); credentials from
  # google-github-actions/auth (Workload Identity Federation).
  backend "gcs" {
    prefix = "truco-js/vercel"
  }
}

# Authenticates with the GitHub OIDC token in VERCEL_TERRAFORM_OIDC_TOKEN_FILE_PATH,
# exchanged for a short-lived token (policy: infra/bootstrap/vercel.tf).
provider "vercel" {
  team = var.vercel_team_id
}

# The project was created by importing the repo in the Vercel dashboard.
import {
  to = vercel_project.app
  id = var.vercel_project_id
}

resource "vercel_project" "app" {
  name = var.project_name

  # No git_repository: GitHub Actions deploys with the Vercel CLI, so Vercel's own
  # Git integration is disconnected and pushes no longer deploy twice.

  # The app has its own password gate (backend/app/access.py), and CI smoke-tests
  # each deployment's /api/health, so Vercel Authentication stays off.
  vercel_authentication = {
    deployment_type = "none"
  }

  auto_assign_custom_domains = true

  lifecycle {
    # vercel.json's services define these; the project-level values don't apply.
    ignore_changes = [framework, build_command, install_command, output_directory, dev_command, root_directory]
  }
}

resource "vercel_project_environment_variables" "config" {
  project_id = vercel_project.app.id

  variables = [
    for key, value in var.config_env : {
      key       = key
      value     = value
      target    = ["production", "preview"]
      sensitive = false
    }
  ]
}
