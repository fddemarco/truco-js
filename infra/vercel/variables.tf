variable "vercel_team_id" {
  description = "The Vercel team ID (team_...). CI passes vars.VERCEL_ORG_ID."
  type        = string
}

variable "vercel_project_id" {
  description = "The Vercel project ID (prj_...). CI passes vars.VERCEL_PROJECT_ID."
  type        = string
}

variable "project_name" {
  description = "The Vercel project's name, as shown in the dashboard."
  type        = string
  default     = "truco-js"
}

variable "config_env" {
  description = "Non-secret environment variables for production and preview."
  type        = map(string)
  default = {
    LOG_FILE   = "false" # the function's filesystem is read-only
    LOG_FORMAT = "json"
  }
}
