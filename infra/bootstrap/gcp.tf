# Terraform state for infra/vercel lives in GCS. GitHub Actions reaches it through
# Workload Identity Federation: the job's OIDC token is exchanged for a short-lived
# GCP token, with no service account key anywhere.

resource "google_project_service" "this" {
  for_each = toset([
    "iam.googleapis.com",
    "iamcredentials.googleapis.com",
    "sts.googleapis.com",
    "storage.googleapis.com",
  ])

  service            = each.value
  disable_on_destroy = false
}

resource "google_storage_bucket" "tfstate" {
  name     = var.state_bucket_name
  location = var.gcp_region

  uniform_bucket_level_access = true
  public_access_prevention    = "enforced"

  # Old state versions are kept so a bad apply can be rolled back.
  versioning {
    enabled = true
  }

  lifecycle_rule {
    condition {
      num_newer_versions = 20
      with_state         = "ARCHIVED"
    }
    action {
      type = "Delete"
    }
  }

  lifecycle {
    prevent_destroy = true
  }

  depends_on = [google_project_service.this]
}

resource "google_iam_workload_identity_pool" "github" {
  workload_identity_pool_id = "github-actions"
  display_name              = "GitHub Actions"
  description               = "OIDC tokens from GitHub Actions workflows"

  depends_on = [google_project_service.this]
}

resource "google_iam_workload_identity_pool_provider" "github" {
  workload_identity_pool_id          = google_iam_workload_identity_pool.github.workload_identity_pool_id
  workload_identity_pool_provider_id = "github"
  display_name                       = "GitHub"

  attribute_mapping = {
    "google.subject"          = "assertion.sub"
    "attribute.repository"    = "assertion.repository"
    "attribute.repository_id" = "assertion.repository_id"
    "attribute.environment"   = "assertion.environment"
    "attribute.ref"           = "assertion.ref"
  }

  # Only this repository's main branch, in the two infra environments. The repository
  # ID guards against the name being deleted and re-created by someone else.
  attribute_condition = join(" && ", [
    "assertion.repository_id == '${data.github_repository.this.repo_id}'",
    "assertion.ref == 'refs/heads/main'",
    "assertion.environment in ['${local.env_infra_plan}', '${local.env_infra}']",
  ])

  oidc {
    issuer_uri = "https://token.actions.githubusercontent.com"
  }
}

# Direct federation: the GitHub identities get the bucket role themselves, without
# impersonating a service account.
resource "google_storage_bucket_iam_member" "tfstate" {
  for_each = toset([local.env_infra_plan, local.env_infra])

  bucket = google_storage_bucket.tfstate.name
  role   = "roles/storage.objectUser"
  member = "principalSet://iam.googleapis.com/${google_iam_workload_identity_pool.github.name}/attribute.environment/${each.value}"
}
