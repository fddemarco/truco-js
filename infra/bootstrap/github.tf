# The GitHub side: environments (which branches may use them, who approves) and the
# non-secret IDs the workflows read as `vars.*`. There are no secrets to store.

data "github_repository" "this" {
  full_name = var.github_repository
}

data "github_user" "reviewers" {
  for_each = toset(length(var.infra_reviewers) > 0 ? var.infra_reviewers : [local.github_owner])
  username = each.value
}

resource "github_repository_environment" "preview" {
  repository  = local.github_repo
  environment = local.env_preview
}

# Production, infra-plan and infra only accept jobs from main.
resource "github_repository_environment" "main_only" {
  for_each = toset([local.env_production, local.env_infra_plan, local.env_infra])

  repository  = local.github_repo
  environment = each.value

  deployment_branch_policy {
    protected_branches     = false
    custom_branch_policies = true
  }

  # Every terraform apply waits for a reviewer, after the plan is in the run summary.
  dynamic "reviewers" {
    for_each = each.value == local.env_infra ? [1] : []
    content {
      users = [for u in data.github_user.reviewers : tonumber(u.id)]
    }
  }
}

resource "github_repository_environment_deployment_policy" "main_only" {
  for_each = github_repository_environment.main_only

  repository     = local.github_repo
  environment    = each.value.environment
  branch_pattern = "main"
}

resource "github_actions_variable" "this" {
  for_each = {
    VERCEL_ORG_ID                  = var.vercel_team_id
    VERCEL_PROJECT_ID              = var.vercel_project_id
    TF_STATE_BUCKET                = google_storage_bucket.tfstate.name
    GCP_WORKLOAD_IDENTITY_PROVIDER = google_iam_workload_identity_pool_provider.github.name
    VERCEL_DEPLOY_POLICY_ID        = vercel_oidc_federation_policy.deploy.id
    VERCEL_TERRAFORM_POLICY_ID     = vercel_oidc_federation_policy.terraform.id
  }

  repository    = local.github_repo
  variable_name = each.key
  value         = each.value
}
