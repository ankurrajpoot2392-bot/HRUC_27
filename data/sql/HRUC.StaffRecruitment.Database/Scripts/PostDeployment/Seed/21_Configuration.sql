INSERT INTO [config].[Configuration]
(
    [ApplicationName],
    [Environment],
    [Category],
    [ConfigurationKey],
    [ConfigurationValue],
    [ValueType],
    [Description],
    [IsActive]
)
SELECT
    N'AgencyStaffing',
    N'All',
    Source.[Category],
    Source.[ConfigurationKey],
    Source.[ConfigurationValue],
    Source.[ValueType],
    Source.[Description],
    CAST(1 AS BIT)
FROM
(
    VALUES
    (
        N'CodeGeneration',
        N'HRUCCodeCounter',
        N'31',
        'Integer',
        N'Counter used to generate unique HRUC codes for staffing requests.'
    ),
    (
        N'CodeGeneration',
        N'HRUCCodeCounter_VACANT_POST',
        N'0',
        'Integer',
        N'Last issued sequence number for VAC codes. First generated number is 1.'
    ),
    (
        N'CodeGeneration',
        N'HRUCCodeCounter_LONGTERM_SICKNESS',
        N'0',
        'Integer',
        N'Last issued sequence number for SIC codes. First generated number is 1.'
    ),
    (
        N'CodeGeneration',
        N'HRUCCodeCounter_MATERNITY_PATERNITY',
        N'0',
        'Integer',
        N'Last issued sequence number for MPL codes. First generated number is 1.'
    ),
    (
        N'CodeGeneration',
        N'HRUCCodeCounter_REMISSION',
        N'0',
        'Integer',
        N'Last issued sequence number for REM codes. First generated number is 1.'
    ),
    (
        N'CodeGeneration',
        N'HRUCCodeCounter_ADDITIONAL_PORTFOLIO',
        N'0',
        'Integer',
        N'Last issued sequence number for POR codes. First generated number is 1.'
    ),
    (
        N'CodeGeneration',
        N'HRUCCodeCounter_OTHER',
        N'0',
        'Integer',
        N'Last issued sequence number for OTH codes. First generated number is 1.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.costCentre',
        N'Provide your cost centre (xxx-xxx)',
        'String',
        N'Tooltip: Cost Centre field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.staffingRequirement',
        N'Is the requirement term-time only or for the full academic year?',
        'String',
        N'Tooltip: Staffing Requirement / Type field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.establishmentNumber',
        N'Provide the Establishment number for the post you are requesting cover for',
        'String',
        N'Tooltip: Establishment Number field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.otherReason',
        N'Provide a brief description of the reason for requiring agency cover.',
        'String',
        N'Tooltip: Other reason field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.candidateName',
        N'If you are extending an existing agency worker''s assignment or re-engaging a previous agency worker, please provide their full name.',
        'String',
        N'Tooltip: Existing Candidate Name field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.agencyName',
        N'Select Reed or choose Other to enter another agency.',
        'String',
        N'Tooltip: Agency Name field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.comments',
        N'Any additional context, notes, or information relevant to this request.',
        'String',
        N'Tooltip: Comments field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.attachment',
        N'Accepted formats: PDF, Word, Excel, image files. Max size: 10 MB.',
        'String',
        N'Tooltip: Business Justification attachment field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.department',
        N'Select your department',
        'String',
        N'Tooltip: Department / School field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.reasonForAgencyCover',
        N'Select the reason for agency requirement',
        'String',
        N'Tooltip: Reason for Agency Cover field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.topLevelPosition',
        N'Select the position requiring agency cover',
        'String',
        N'Tooltip: Top-level Position field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.jobTitle',
        N'Please specify the job title of the required agency postholder.',
        'String',
        N'Tooltip: Job Title field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.hoursPerWeek',
        N'Full-time working hours are 36 hours per week..',
        'String',
        N'Tooltip: Full-time working hours are 36 hours per week.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.fromDate',
        N'Agency required from (date)',
        'String',
        N'Tooltip: From Date field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.toDate',
        N'Agency required to (date)',
        'String',
        N'Tooltip: To Date field on the new staffing request form.'
    ),
    (
        N'RequestFormTooltip',
        N'NewStaffingRequest.authorisedBy',
        N'Authorised by Head of School/Service',
        'String',
        N'Tooltip: Authorised by Head of School / Service field on the new staffing request form.'
    )
) AS Source
(
    [Category],
    [ConfigurationKey],
    [ConfigurationValue],
    [ValueType],
    [Description]
)
WHERE NOT EXISTS
(
    SELECT 1
    FROM [config].[Configuration] AS Target WITH (UPDLOCK, HOLDLOCK)
    WHERE Target.[ApplicationName]  = N'AgencyStaffing'
      AND Target.[Environment]      = N'All'
      AND Target.[Category]         = Source.[Category]
      AND Target.[ConfigurationKey] = Source.[ConfigurationKey]
);
GO