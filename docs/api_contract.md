# BloomLoop API Contract

Status: Proposed - Pending team approval

Content-Type: application/json

## Endpoints

POST /events
Create a new event.

GET /events
Retrieve registered events.

POST /forecast
Generate floral waste prediction.

POST /batches
Declare floral waste batches.

GET /processors
Retrieve available processors.

POST /optimize
Generate optimized recovery allocation.

POST /simulate
Generate alternative recovery plan.

GET /impact
Retrieve recovery metrics.

## Optimization Request

batches: Array of flower batches
processors: Array of recovery processors

## Optimization Response

total_waste_kg: Number
allocated_kg: Number
unallocated_kg: Number
recovery_percentage: Number
allocations: Array

## Validation Rules

Waste quantities must be non-negative.
Processor capacity must be non-negative.
Batch IDs must be unique.
Processor IDs must be unique.
Incompatible allocations are prohibited.
Unavailable processors cannot receive waste.

## Error Responses

400 or 422: Invalid input
401: Authentication required
403: Permission denied
404: Resource not found
500: Internal server error

## Units

All waste quantities are measured in kilograms.

## Important

Allocated waste is planned recovery,
not confirmed recycled waste.