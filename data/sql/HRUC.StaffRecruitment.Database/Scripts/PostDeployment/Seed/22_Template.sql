-- HRUC / Agency Staffing: email template seeds
-- Idempotent: preserves existing edited templates across deployments.
-- Ensure AttachmentName exists in config.Template CREATE TABLE before publishing.
SET NOCOUNT ON;
GO

-- STAFFING_FINANCE_REVIEW
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'STAFFING_FINANCE_REVIEW'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'STAFFING_FINANCE_REVIEW',
        N'Email',
        N'Staffing Request - Finance Review',
        N'Email sent to Finance Reviewers when a staffing request is submitted.',
        N'Action required: {{College}} Review Agency Staffing Request {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 

  <p>Dear Colleague,</p> 

  <p>A new Agency Staffing Request has been submitted and is ready for Finance review.</p> 

  <table style="border-collapse:collapse;margin:12px 0;"> 

    <tr><td style="padding:4px 16px 4px 0;"><strong>Request ID</strong></td><td style="padding:4px 0;">{{RequestId}}</td></tr> 

    <tr><td style="padding:4px 16px 4px 0;"><strong>Department</strong></td><td style="padding:4px 0;">{{Department}}</td></tr> 

    <tr><td style="padding:4px 16px 4px 0;"><strong>Requester</strong></td><td style="padding:4px 0;">{{RequesterName}}</td></tr> 

  </table> 

  <p>Please review the request in the Agency Staffing application.<br> 

     <a href="{{DescriptionLink}}">View Request</a></p> 

  <p>Agency Staffing Application</p> 

  <p>This is an automated notification. Please do not reply to this email.</p> 

</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","College","Department","RequesterName","DescriptionLink"]',
        1,
        1,
        N'System',
        NULL
    );
END;
GO

-- STAFFING_REQUEST_SUBMITTED
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'STAFFING_REQUEST_SUBMITTED'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'STAFFING_REQUEST_SUBMITTED',
        N'Email',
        N'Staffing Request - Submitted Confirmation',
        N'Email sent to the requester confirming their staffing request was submitted.',
        N'Agency Staffing Request submitted {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 

  <p>Dear Colleague,</p> 

  <p>Your Agency Staffing Request has been submitted successfully with Request ID <strong>{{RequestId}}</strong>.</p> 

  <p>You can view your request in the Agency Staffing application.<br> 

     <a href="{{DescriptionLink}}">View Request</a></p> 

  <p>Agency Staffing Application</p> 

  <p>This is an automated notification. Please do not reply to this email.</p> 

</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","DescriptionLink"]',
        1,
        1,
        N'System',
        NULL
    );
END;
GO

-- STAFFING_APPROVED
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'STAFFING_APPROVED'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'STAFFING_APPROVED',
        N'Email',
        N'Staffing Request - Approved',
        N'Email sent to the Requester when Finance approves a staffing request and the HRUC code is generated.',
        N'Your Agency Staffing Request has been approved - {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;">
 
  <p>Dear Colleague,</p>
 
  <p>Your Agency Staffing Request {{RequestId}} has been approved by Finance.</p>
 
  <table style="border-collapse:collapse;margin:12px 0;">
 
    <tr><td style="padding:4px 16px 4px 0;"><strong>HRUC Code</strong></td><td style="padding:4px 0;">{{hrucCode}}</td></tr>
 
    <tr><td style="padding:4px 16px 4px 0;"><strong>Approved Date Range</strong></td><td style="padding:4px 0;">{{approvedFromDate}} - {{approvedToDate}}</td></tr>
 
  </table>
 
  <p>You can view your approved request in the Agency Staffing application.<br>
 
     <a href="{{DescriptionLink}}">View Request</a></p>
 
  <p>Agency Staffing Application</p>
 
  <p>This is an automated notification. Please do not reply to this email.</p>
 
</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","hrucCode","externalRate","approvedFromDate","approvedToDate","DescriptionLink"]',
        1,
        1,
        N'Apoorv Singh',
        NULL
    );
END;
GO

-- STAFFING_RETURNED
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'STAFFING_RETURNED'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'STAFFING_RETURNED',
        N'Email',
        N'Staffing Request - Returned',
        N'Email sent to the Requester when Finance returns a staffing request for amendment.',
        N'Action required: Agency Staffing Request returned - {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 

  <p>Dear Colleague,</p> 

  <p>Your Agency Staffing Request {{RequestId}} has been returned by Finance for amendment.</p> 

  <table style="border-collapse:collapse;margin:12px 0;"> 

    <tr><td style="padding:4px 16px 4px 0;"><strong>Return Reason</strong></td><td style="padding:4px 0;">{{ReturnReason}}</td></tr> 

  </table> 

  <p>Please review the comments, update your request and resubmit it through the Agency Staffing application.<br> 

     <a href="{{DescriptionLink}}">View Request</a></p> 

  <p>Agency Staffing Application</p> 

  <p>This is an automated notification. Please do not reply to this email.</p> 

</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","ReturnReason","DescriptionLink"]',
        1,
        1,
        N'Apoorv Singh',
        NULL
    );
END;
GO

-- STAFFING_REJECTED
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'STAFFING_REJECTED'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'STAFFING_REJECTED',
        N'Email',
        N'Staffing Request - Rejected',
        N'Email sent to the Requester when Finance rejects a staffing request.',
        N'Agency Staffing Request rejected - {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 

  <p>Dear Colleague,</p> 

  <p>Your Agency Staffing Request {{RequestId}} has been reviewed and rejected by Finance.</p> 

  <table style="border-collapse:collapse;margin:12px 0;"> 

    <tr><td style="padding:4px 16px 4px 0;"><strong>Rejection Reason</strong></td><td style="padding:4px 0;">{{RejectionReason}}</td></tr> 

  </table> 

  <p>You can view the request and its details in the Agency Staffing application.<br> 

     <a href="{{DescriptionLink}}">View Request</a></p> 

  <p>Agency Staffing Application</p> 

  <p>This is an automated notification. Please do not reply to this email.</p> 

</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","RejectionReason","DescriptionLink"]',
        1,
        1,
        N'Apoorv Singh',
        NULL
    );
END;
GO

-- STAFFING_OUT_OF_BUDGET
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'STAFFING_OUT_OF_BUDGET'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'STAFFING_OUT_OF_BUDGET',
        N'Email',
        N'Staffing Request - Out of Budget',
        N'Email sent to the Requester (Cc Finance team) when a staffing request is out of budget. Business Justification form is attached.',
        N'Action required: Business Justification for Agency Staffing Request - {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 

  <p>Dear Colleague,</p> 

  <p>Your Agency Staffing Request {{RequestId}} has been reviewed by Finance and requires additional business justification as it is outside the existing budget.</p> 

  <p>Please complete the attached Business Justification Form and email it to the relevant Finance Business Partner for review and approval.</p> 

  <p>Once the Business Justification has been approved, please upload the approved document to your original request in the Agency Staffing application and resubmit it for Finance review.<br> 

     <a href="{{DescriptionLink}}">View Request</a></p> 

  <p>Agency Staffing Application</p> 

  <p>This is an automated notification. Please do not reply to this email.</p> 

</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","DescriptionLink"]',
        1,
        1,
        N'Apoorv Singh',
        N'Business Justification and Resource Approval Form_agency request'
    );
END;
GO

-- Agency Staffing – Weekly Request Summary
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'AGENCY_STAFFING_WEEKLY_SUMMARY'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'AGENCY_STAFFING_WEEKLY_SUMMARY',
        N'Email',
        N'Agency Staffing – Weekly Request Summary',
        N'One organisation-wide consolidated report sent to the agreed Finance and POD recipients.',
        N'Agency Staffing – Weekly Request Summary – {{reportDate}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 
        <p>Dear Colleague,</p> 
        <p>Please find attached the weekly Agency Staffing Request Summary for your responsible area(s).</p> 
        <p>Reporting Period: {{startDate}} – {{endDate}}</p> 
        <p>The report includes requests submitted during this period and their latest statuses.</p> 
        <p>Agency Staffing Application</p> 
        <p>This is an automated notification. Please do not reply to this email.</p> 

      </div>',
        N'text/html',
        N'en-GB',
        N'["reportDate","startDate","endDate"]',
        1,
        1,
        N'HRUC Hub',
        N''
    );
END;
GO

-- Agency Staffing - Requester Reminder Notification for unactioned return requests
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'AGENCY_STAFFING_RETURNED_REQUEST_REMINDER'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'AGENCY_STAFFING_RETURNED_REQUEST_REMINDER',
        N'Email',
        N'Agency Staffing - Returned Request Reminder',
        N'Requester Reminder Notification for unactioned return requests.',
        N'Agency Staffing – Action Reminder: Returned Request – {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;"> 
        <p>Dear Colleague,</p> 
        <p>This is a reminder that your Agency Staffing Request {{RequestId}} has been returned by Finance and is awaiting your action..</p> 
        <p>Please review the request, make the necessary amendments and resubmit it in the Agency Staffing application.<br> 
        <a href="{{DescriptionLink}}">View Request</a></p>  
        <p>Agency Staffing Application</p> 
        <p>This is an automated notification. Please do not reply to this email.</p> 

      </div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","DescriptionLink"]',
        1,
        1,
        N'HRUC Hub',
        N''
    );
END;
GO

-- Agency Staffing - Submitted Request Reminder for Finance Reviewers
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'AGENCY_STAFFING_SUBMITTED_REQUEST_REMINDER'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'AGENCY_STAFFING_SUBMITTED_REQUEST_REMINDER',
        N'Email',
        N'Agency Staffing - Submitted Request Reminder',
        N'Reminder to Finance Reviewers about staffing requests awaiting a decision for at least 48 hours.',
        N'Agency Staffing – Action Reminder: Request Awaiting Finance Review – {{RequestId}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;">
  <p>Dear Colleague,</p>
  <p>This is a reminder that the following Agency Staffing Request has been awaiting Finance review for more than 48 hours.</p>
  <p>Request ID: {{RequestId}}</p>
  <p>Please review the request and take the necessary action in the Agency Staffing application.</p>
  <p><a href="{{DescriptionLink}}">View the request</a>.</p>
  <p>Agency Staffing Application</p>
  <p>This is an automated email. Please do not reply.</p>
</div>',
        N'text/html',
        N'en-GB',
        N'["RequestId","DescriptionLink"]',
        1,
        1,
        N'HRUC Hub',
        N''
    );
END;
GO

-- Agency Staffing - Weekly Budget Holder Summary
IF NOT EXISTS (
    SELECT 1 FROM [config].[Template]
    WHERE [ApplicationName] = N'TemporaryStaffing'
      AND [Environment] = N'All'
      AND [TemplateKey] = N'AGENCY_STAFFING_WEEKLY_BUDGET_HOLDER_SUMMARY'
      AND [Version] = 1
)
BEGIN
    INSERT INTO [config].[Template]
    ([ApplicationName], [Environment], [TemplateKey], [TemplateType], [TemplateName], [Description], [Subject], [Body], [ContentType], [LanguageCode], [ParametersJson], [Version], [IsActive], [CreatedBy], [AttachmentName])
    VALUES
    (
        N'TemporaryStaffing',
        N'All',
        N'AGENCY_STAFFING_WEEKLY_BUDGET_HOLDER_SUMMARY',
        N'Email',
        N'Agency Staffing - Weekly Budget Holder Summary',
        N'Weekly Excel summary of staffing requests for each budget holder''s assigned areas.',
        N'Agency Staffing – Weekly Request Summary – {{reportDate}}',
        N'<div style="font-family:Segoe UI,Arial,sans-serif;font-size:14px;color:#1f2937;">
  <p>Dear Colleague,</p>
  <p>Please find attached the weekly Agency Staffing Request Summary for your responsible area(s).</p>
  <p>Reporting Period: {{startDate}} – {{endDate}}.</p>
  <p>The report includes requests submitted during this period and their latest statuses.</p>
  <p>Agency Staffing Application</p>
  <p>This is an automated email. Please do not reply.</p>
</div>',
        N'text/html',
        N'en-GB',
        N'["reportDate","startDate","endDate"]',
        1,
        1,
        N'HRUC Hub',
        N''
    );
END;
GO
