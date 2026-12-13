variable "github_repository" {
  description = "The repository whose workflows are trusted, as owner/name."
  type        = string
  default     = "fddemarco/truco-js"
}

variable "gcp_project_id" {
  description = "The GCP project that holds the Terraform state bucket and the workload identity pool."
  type        = string
}

variable "gcp_region" {
  description = "Location of the state bucket."
  type        = string
  default     = "us-east1"
}

variable "state_bucket_name" {
  description = "Name of the GCS bucket for Terraform state. Bucket names are global, so pick a unique one."
  type        = string
}

variable "vercel_team_id" {
  description = "The Vercel team ID (team_...), from the team's General settings. Personal accounts have one too."
  type        = string
}

variable "vercel_project_id" {
  description = "The existing Vercel project's ID (prj_...), from the project's General settings."
  type        = string
}

variable "infra_reviewers" {
  description = "GitHub logins that must approve every terraform apply of infra/vercel. Defaults to the repository owner."
  type        = list(string)
  default     = []
}
