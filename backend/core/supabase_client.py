from typing import Optional
from supabase import create_client, Client
from core.config import settings

_client: Optional[Client] = None
_admin_client: Optional[Client] = None


def get_client() -> Client:
    global _client
    if _client is None:
        _client = create_client(settings.supabase_url, settings.supabase_anon_key)
    return _client


def get_admin_client() -> Client:
    """Service-role client — bypasses RLS. Use only in trusted server-side code."""
    global _admin_client
    if _admin_client is None:
        _admin_client = create_client(settings.supabase_url, settings.supabase_service_key)
    return _admin_client
