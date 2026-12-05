-- RiskVision AI — Phase 2 Migration 004
-- Harden SECURITY DEFINER trigger functions from public RPC execution

revoke execute on function public.handle_new_user() from public, anon, authenticated;
