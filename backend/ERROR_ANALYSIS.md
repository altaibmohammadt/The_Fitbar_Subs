# Error Analysis: meals_count undefined

## Problem Description
The error `TypeError: Cannot read properties of undefined (reading 'meals_count')` occurs in the customer edit page when trying to access package information.

## Root Cause Analysis

### 1. Data Structure Mismatch
The API returns customer data with subscription information that includes a `package` object with `meals_count` and `salads_count`, but the frontend interface `CustomerWithPackage` only expects `package_id`.

### 2. Package Information Access
In the `calculateNewBalance` function and package display code, the code assumes package objects have `meals_count` and `salads_count` properties, but some packages might be undefined or malformed.

### 3. Defensive Programming Missing
The code doesn't handle cases where:
- Package data is not loaded yet
- Package lookup fails
- Subscription data is incomplete

## Files to Fix
1. `src/app/admin/customers/[phone]/edit/page.tsx` - Add null checks and proper error handling
2. `src/types/index.ts` - Update interface to match actual API response structure
3. Possibly `src/lib/models.ts` - Ensure consistent data structure

## Solution Plan
1. Add null/undefined checks before accessing package properties
2. Add loading states for packages
3. Update type definitions to match actual API response
4. Add error boundaries and fallback states
5. Test with actual data to ensure compatibility

## Expected Outcome
Eliminate the `meals_count` undefined error and provide graceful handling when package data is missing or incomplete.
