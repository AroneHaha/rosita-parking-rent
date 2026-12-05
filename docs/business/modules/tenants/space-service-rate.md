# Parking Space Capacity & Rental Rates

## 1. Parking Space Capacity

Our parking facility has a total of **16 parking spaces**.

The number of vehicles that can occupy each space depends on the vehicle type:

- **4-wheeled vehicle:** 1 vehicle per space.
- **3-wheeled vehicle:** 2 vehicles per space (front and back).
- **2-wheeled vehicle:** 4 vehicles per space.

### 1.1 Vehicle Combination Rules

A single parking space can accommodate different vehicle combinations, provided that the total capacity is not exceeded.

The following rules apply:

- If a space is occupied by one 4-wheeled vehicle, no other vehicle can occupy that space.
- If a space has one 3-wheeled vehicle, it can still accommodate two 2-wheeled vehicles.
- If a space has one 2-wheeled vehicle, it can still accommodate one 3-wheeled vehicle.
- If a space has three 2-wheeled vehicles, it can only accommodate one additional 2-wheeled vehicle. No 3-wheeled or 4-wheeled vehicles can be accommodated.
- Two 3-wheeled vehicles can occupy the same space, but no additional vehicles can be accommodated.
- A space occupied by one 3-wheeled vehicle and two 2-wheeled vehicles is considered full.

**Important:** The system must automatically calculate the remaining capacity of each parking space based on the vehicles currently occupying it. It must not allow a vehicle combination that exceeds the space's capacity.

## 2. Parking Rental Rates

Rental rates depend on the vehicle type and the selected rental duration.

### 2.1 Two-Wheeled Vehicles

| Rental Duration | Regular Rate | Discounted Rate |
|---|---:|---:|
| Per Day | ₱40 | — |
| 7 Days | ₱245 | ₱35/day |
| 30 Days | ₱1,050 | ₱1,000 |

**Pricing Rules:**
- Daily rental costs ₱40.
- The 7-day rate is ₱245, equivalent to ₱35 per day.
- The 7-day rate is only available when the rental duration is exactly 7 days or longer. It must not apply to rentals of 6 days or fewer.
- The 30-day rate is ₱1,050, discounted to ₱1,000 when the customer avails of the full 30-day rental.

### 2.2 Three-Wheeled Vehicles

| Rental Duration | Regular Rate | Discounted Rate |
|---|---:|---:|
| Per Day | ₱60 | — |
| 7 Days | ₱385 | ₱55/day |
| 30 Days | ₱1,650 | ₱1,500 |

**Pricing Rules:**
- Daily rental costs ₱60.
- The 7-day rate is ₱385, equivalent to ₱55 per day.
- The 7-day rate is only available when the rental duration is exactly 7 days or longer. It must not apply to rentals of 6 days or fewer.
- The 30-day rate is ₱1,650, discounted to ₱1,500 when the customer avails of the full 30-day rental.

### 2.3 Four-Wheeled Vehicles

| Rental Duration | Regular Rate | Discounted Rate |
|---|---:|---:|
| Per Day | ₱120 | — |
| 7 Days | ₱770 | ₱110/day |
| 30 Days | ₱3,300 | ₱3,250 |

**Pricing Rules:**
- Daily rental costs ₱120.
- The 7-day rate is ₱770, equivalent to ₱110 per day.
- The 7-day rate is only available when the rental duration is exactly 7 days or longer. It must not apply to rentals of 6 days or fewer.
- The 30-day rate is ₱3,300, discounted to ₱3,250 when the customer avails of the full 30-day rental.

## 3. General Rental Rules

1. The parking facility has a fixed capacity of 16 parking spaces.
2. Each parking space must track its current occupants and remaining capacity.
3. Vehicle combinations must follow the defined capacity rules.
4. The system must prevent overcapacity and invalid vehicle combinations.
5. Rental rates must be calculated based on vehicle type and rental duration.
6. Discounts must only be applied when the customer qualifies for the corresponding rental package.
7. The system must display the correct rental amount before confirming a reservation or rental.