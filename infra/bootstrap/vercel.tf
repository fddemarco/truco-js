# Vercel OIDC federation policies: GitHub Actions jobs exchange their OIDC token for a
# short-lived Vercel CLI token (vercel/authenticate-cli-action, and the Terraform
# provider's oidc_token_file_path). Each policy is bound to this project, and the
# environment claim keeps exactly one policy matching each job.

locals {
  github_issuer = "https://token.actions.githubusercontent.com"
  # GitHub's default audience for a token requested without one.
  github_audience = "https://github.com/${local.github_owner}"
}

resource "vercel_oidc_federation_policy" "deploy" {
  name       = "${var.github_repository} deploys (GitHub Actions)"
  client     = "vercel"
  issuer_url = local.github_issuer

  claims = [
    { name = "aud", values = [{ value = local.github_audience }] },
    { name = "repository_id", values = [{ value = tostring(data.github_repository.this.repo_id) }] },
    {
      name = "environment"
      values = [
        { value = local.env_preview },
        { value = local.env_production },
      ]
    },
  ]

  commands = ["deploy"]

  resources = {
    project_ids = [var.vercel_project_id]
  }
}

resource "vercel_oidc_federation_policy" "terraform" {
  name       = "${var.github_repository} terraform (GitHub Actions)"
  client     = "vercel"
  issuer_url = local.github_issuer

  claims = [
    { name = "aud", values = [{ value = local.github_audience }] },
    { name = "repository_id", values = [{ value = tostring(data.github_repository.this.repo_id) }] },
    { name = "ref", values = [{ value = "refs/heads/main" }] },
    {
      name = "environment"
      values = [
        { value = local.env_infra_plan },
        { value = local.env_infra },
      ]
    },
  ]

  # Terraform manages project settings, so it needs more than CLI commands. It is
  # still bounded to this one project, and only main can reach it.
  permissions = ["*"]

  resources = {
    project_ids = [var.vercel_project_id]
  }
}
