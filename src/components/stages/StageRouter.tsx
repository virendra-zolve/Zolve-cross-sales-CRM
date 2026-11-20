import React from 'react';
import GenericStageForm from '../GenericStageForm';
import ApplicantProfileStage from './ApplicantProfileStage';
import ResidenceDestinationStage from './ResidenceDestinationStage';
import EducationDetailsStage from './EducationDetailsStage';
import LoanApplicationDetailsStage from './LoanApplicationDetailsStage';
import ReviewSubmitStage from './ReviewSubmitStage';
import { getSharedEducationLoanStageConfig } from '../../config/educationLoanStages';

interface StageRouterProps {
  stageName: string;
  formData: Record<string, any>;
  validationErrors: Record<string, string>;
  onFieldChange: (fieldName: string, value: any) => void;
  onValidationChange?: (isValid: boolean) => void;
}

/**
 * StageRouter - Routes to the appropriate stage component based on stage name
 * Handles both generic stages and specialized stage components
 */
const StageRouter: React.FC<StageRouterProps> = ({
  stageName,
  formData,
  validationErrors,
  onFieldChange,
  onValidationChange,
}) => {
  switch (stageName) {
    case 'Applicant Profile':
      return (
        <ApplicantProfileStage
          formData={formData}
          validationErrors={validationErrors}
          onFieldChange={onFieldChange}
          onValidationChange={onValidationChange}
        />
      );

    case 'Residence & Destination':
      return (
        <ResidenceDestinationStage
          formData={formData}
          validationErrors={validationErrors}
          onFieldChange={onFieldChange}
          onValidationChange={onValidationChange}
        />
      );

    case 'Education Details':
      return (
        <EducationDetailsStage
          formData={formData}
          validationErrors={validationErrors}
          onFieldChange={onFieldChange}
          onValidationChange={onValidationChange}
        />
      );

    case 'Loan Application Details':
      return (
        <LoanApplicationDetailsStage
          formData={formData}
          validationErrors={validationErrors}
          onFieldChange={onFieldChange}
          onValidationChange={onValidationChange}
        />
      );

    case 'Submit':
      return <ReviewSubmitStage formData={formData} />;

    case 'Review & Submit':
      return <ReviewSubmitStage formData={formData} />;

    default: {
      const config = getSharedEducationLoanStageConfig(stageName);
      if (config) {
        return (
          <GenericStageForm
            config={config}
            formData={formData}
            validationErrors={validationErrors}
            onFieldChange={onFieldChange}
            onValidationChange={onValidationChange}
          />
        );
      }
      return (
        <div className="rounded-lg border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center">
          <p className="text-sm font-semibold text-slate-600">{stageName}</p>
          <p className="mt-1 text-xs text-slate-500">Stage form coming soon</p>
        </div>
      );
    }
  }
};

export default StageRouter;
