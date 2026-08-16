# Balance Checking Implementation Plan

## Current Understanding
The system has customers with subscriptions containing remaining_meals and remaining_salads counts. Currently, the order taking pages don't show customer balance or prevent orders when balance is zero.

## Task Requirements
1. **Display customer balance** in take order pages before submitting orders
2. **Prevent order submission** when meal/salad balance is zero
3. **Show appropriate messages** when balances are insufficient

## Implementation Plan

### 1. Update Customer API Response (/src/app/api/customers/[phone]/route.ts)
- Modify GET endpoint to include subscription data
- Return customer with subscription information (remaining_meals, remaining_salads)

### 2. Update Customer Models (/src/lib/models.ts)
- Modify getCustomerByPhone to include subscription data
- Join with subscriptions and packages tables
- Return CustomerWithSubscription type

### 3. Update Type Definitions (/src/types/index.ts)
- Ensure CustomerWithSubscription type is properly defined
- Add balance validation utilities

### 4. Update Staff Order Page (/src/app/staff/page.tsx)
- Display customer balance information when customer is found
- Add balance validation before allowing order submission
- Show appropriate warnings/messages for low balances
- Disable order buttons when respective balance is zero

### 5. Update Admin Order Page (/src/app/admin/page.tsx)
- Implement same balance display and validation logic as staff page
- Ensure consistent user experience across both order taking interfaces

### 6. Update Order Creation Logic
- Add server-side validation to prevent orders when balance is zero
- Update createOrder function in models.ts to check balances before creating orders

## Expected User Experience
1. Staff searches for customer by phone
2. System shows customer info **AND** current balance (e.g., "5 meals, 3 salads remaining")
3. Staff selects meal/salad type
4. If balance is zero for selected item:
   - Button is disabled
   - Clear message: "No meals/salads remaining for this customer"
5. If balance is low (≤2):
   - Warning message: "Low balance: only X meals/salads remaining"
6. If balance is sufficient:
   - Normal order process continues

## Files to Modify
- `/src/app/api/customers/[phone]/route.ts` - Include subscription data
- `/src/lib/models.ts` - Update getCustomerByPhone with subscription join
- `/src/app/staff/page.tsx` - Add balance display and validation
- `/src/app/admin/page.tsx` - Add balance display and validation
- `/src/lib/models.ts` - Add server-side order validation

## Testing Requirements
- Test with customers having zero meal balance
- Test with customers having zero salad balance  
- Test with customers having low balances
- Test with customers having sufficient balances
- Verify server-side validation works correctly
