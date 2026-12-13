output "state_bucket" {
  value = google_storage_bucket.tfstate.name
}

output "workload_identity_provider" {
  value = google_iam_workload_identity_pool_provider.github.name
}

output "vercel_policy_ids" {
  value = {
    deploy    = vercel_oidc_federation_policy.deploy.id
    terraform = vercel_oidc_federation_policy.terraform.id
  }
}
