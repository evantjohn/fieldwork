"""Compatibility entry point defaulting to protected-preview host verification."""
from verify_host import main

if __name__=='__main__':main(default_workflow='protected_preview')
