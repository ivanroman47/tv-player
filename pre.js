// Keeps the list of daily mixes sent at sign-in, before the address is cleaned.
{const m=new URLSearchParams(location.hash.slice(1)).get('m');if(m)localStorage.m=m}
