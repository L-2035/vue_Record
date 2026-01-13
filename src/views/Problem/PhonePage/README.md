# PhonePage README.md

# Phone Page

This page is designed for users to submit problems along with relevant images. It includes a form for inputting details and a list to display uploaded images.

## Features

- **Problem Submission Form**: Users can select the importance of the problem, fill in the details, and bind their WeChat ID and nickname.
- **Image Upload**: Users can upload multiple images, which will be previewed as thumbnails on the page.
- **Image Storage**: Uploaded images can be stored using cloud storage services (e.g., Alibaba Cloud OSS or Tencent Cloud COS), with URLs saved in the database linked to the problem ID.
- **Form Validation**: The form includes necessary validations to ensure user inputs meet the required criteria.
- **User Information Binding**: On page load, the user's WeChat ID and nickname are automatically fetched and populated in the form.

## Components

- **PhoneForm.vue**: Implements the problem submission form, including fields for importance, content, and image upload functionality.
- **PhoneList.vue**: Displays a list of uploaded image thumbnails for user review.

## Usage

1. **Form Submission**: When the user fills out the form and submits it, the data, including images and user information, will be processed.
2. **Image Preview**: Users can see a preview of the images they have uploaded before final submission.

## Development Notes

- Ensure that the image upload functionality is properly integrated with the chosen cloud storage service.
- Implement robust form validation to enhance user experience and data integrity.
- Consider user privacy and data protection when handling WeChat user information.