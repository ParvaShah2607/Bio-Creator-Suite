Feature: PDF download on a phone
  People fill in their biodata on a phone and download it as a PDF.

  Background:
    Given I open the site on a phone
    And I have filled in a complete biodata

  Scenario Outline: The PDF is complete
    When I download the PDF using template <template>
    Then every page of the PDF has visible content
    And nothing is cut off at the bottom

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
