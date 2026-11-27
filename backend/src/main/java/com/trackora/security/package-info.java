/**
 * Security Infrastructure for Trackora.
 * 
 * Contains components responsible for authentication and authorization:
 * - JwtTokenProvider (utility to generate, validate, and parse JWT tokens)
 * - JwtAuthenticationFilter (per-request filter intercepting Authorization headers)
 * - UserPrincipal (Spring Security UserDetails adapter)
 */
package com.trackora.security;
