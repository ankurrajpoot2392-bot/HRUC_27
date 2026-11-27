CREATE TABLE [staffing].[HRUCCode]
(
    [HRUCCodeId]       BIGINT IDENTITY(1,1) NOT NULL,
    [StaffingRequestId] BIGINT NOT NULL,
    [HRUCCode]         NVARCHAR(9) NOT NULL,

    CONSTRAINT [PK_HRUCCode]
        PRIMARY KEY CLUSTERED ([HRUCCodeId]),

    CONSTRAINT [FK_HRUCCode_StaffingRequest]
        FOREIGN KEY ([StaffingRequestId])
        REFERENCES [staffing].[StaffingRequest] ([StaffingRequestId]),

    -- A request cannot contain the same code twice.
    -- This index also supports finding all codes for a request.
    CONSTRAINT [UQ_HRUCCode_StaffingRequestId_HRUCCode]
        UNIQUE NONCLUSTERED ([StaffingRequestId], [HRUCCode]),

    CONSTRAINT [CK_HRUCCode_NotBlank]
        CHECK (LEN(LTRIM(RTRIM([HRUCCode]))) > 0)
);
