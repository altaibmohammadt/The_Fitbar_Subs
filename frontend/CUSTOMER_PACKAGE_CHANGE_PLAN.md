# Customer Package Change Implementation Plan

## Current State Analysis

### What Works:
- Customer basic info editing (name, phone)
- Package selection in the frontend form
- Database models for customers, subscriptions, and packages
- API endpoints for customer operations

### What's Missing:
- API endpoint doesn't handle package changes during customer edit
- No logic to update subscription when package is changed
- Remaining meals/salads not updated when switching packages

## Implementation Plan

### 1. Backend API Enhancement (`src/app/api/customers/[phone]/route.ts`)

**Current Issue:**
- PUT method only updates customer name and phone
- `packageId` from frontend is not being processed
- No subscription update logic

**Solution:**
- Extend PUT method to handle package changes
- Add subscription update logic when package changes
- Reset remaining meals/salads to new package values

### 2. Model Functions Enhancement (`src/lib/models.ts`)

**Current Issue:**
- No function to update customer package/subscription
- `updateCustomer` only handles basic customer fields

**Solution:**
- Create `updateCustomerWithPackage` function
- Update `updateSubscription` function to handle package changes
- Add logic to reset remaining counts when package changes

### 3. Frontend Form Logic (`src/app/admin/customers/[phone]/edit/page.tsx`)

**Current Issue:**
- Frontend sends `packageId` but API doesn't use it
- No feedback to user about package change implications

**Solution:**
- Ensure packageId is properly sent to API
- Add confirmation dialog for package changes
- Show remaining meals/salads update preview

### 4. Database Considerations

**Current Schema:**
- `subscriptions` table has `remaining_meals`, `remaining_salads`, `package_id`, `active`
- When package changes, remaining counts should reset to new package values

## Technical Implementation Steps

### Step 1: Update Models (`src/lib/models.ts`)
- Add `updateCustomerWithPackage` function
- Modify subscription update logic to reset remaining counts

### Step 2: Update API Route (`src/app/api/customers/[phone]/route.ts`)
- Extend PUT method to handle package changes
- Add validation for package changes
- Update subscription when package changes

### Step 3: Update Frontend (`src/app/admin/customers/[phone]/edit/page.tsx`)
- Improve package change handling
- Add user feedback for package changes
- Show updated remaining balance

### Step 4: Testing
- Test package change scenarios
- Verify remaining meals/salads update correctly
- Test edge cases (no existing subscription, invalid package)

## Key Design Decisions

1. **Add Remaining Counts:**
   - When changing packages, remaining meals/salads will be ADDED to new package values
   - Example: 5 remaining meals + 10 new package meals = 15 total meals
   - This provides additional value to customers when upgrading packages

2. **Deactivate Old Subscription:**
   - When changing packages, deactivate old subscription
   - Create new subscription with new package

3. **User Feedback:**
   - Inform user that changing package will reset remaining meals/salads
   - Show preview of new balance before confirming

## Files to be Modified

1. `src/lib/models.ts` - Add new model functions
2. `src/app/api/customers/[phone]/route.ts` - Enhance PUT method
3. `src/app/admin/customers/[phone]/edit/page.tsx` - Improve frontend logic

## Expected Outcome

When admin edits a customer and changes their package:
- Customer's subscription is updated to new package
- Remaining meals and salads are reset to new package values
- User receives confirmation of the change
- System maintains proper data consistency
