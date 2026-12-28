Feature: Template details
  Every detail a person fills in appears on their biodata.

  Scenario Outline: No filled field is dropped
    Given every field has been filled in
    Then template <template> shows every field

    Examples:
      | template |
      | 1        |
      | 2        |
      | 3        |
      | 4        |
      | 5        |
      | 6        |
      | 7        |
      | 8        |
      | 9        |
      | 10       |
