import React, { useState } from 'react';
import { Project } from '../types';
// Removed FolderIcon because it is not exported from ./Icons and is not used in this component.
import { ChevronDownIcon, EditIcon } from './Icons';

interface ProjectItemProps {
  project: Project;
  children: React.ReactNode;
  isSidebarOpen: boolean;
  onDrop: (e: React.DragEvent) => void;
  onRename: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

const ProjectItem: React.FC<ProjectItemProps> = ({ project, children, isSidebarOpen, onDrop, onRename, onContextMenu }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [isHovered, setIsHovered] = useState(false);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('bg-teal-100/50');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.currentTarget.classList.remove('bg-teal-100/50');
  };
  
  const handleDrop = (e: React.DragEvent) => {
    onDrop(e);
    e.currentTarget.classList.remove('bg-teal-100/50');
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="rounded-lg transition-colors"
      onContextMenu={onContextMenu}
    >
      <div 
        className={`flex items-center cursor-pointer text-slate-700 hover:text-slate-950 px-2 py-2 ${isSidebarOpen ? 'justify-between' : ''}`}
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className="flex items-center">
            {isSidebarOpen && <span className="text-sm font-medium text-slate-900 truncate" title={project.name}>{project.name}</span>}
        </div>
        {isSidebarOpen && (
          <div className="flex items-center">
              {isHovered && (
                  <button
                      onClick={(e) => {
                          e.stopPropagation();
                          onRename();
                      }}
                      className="p-1 rounded hover:bg-teal-100 mr-1"
                      aria-label={`Rename project ${project.name}`}
                  >
                      <EditIcon />
                  </button>
              )}
              <ChevronDownIcon isOpen={isOpen} />
          </div>
        )}
      </div>
      {isOpen && <div className={`${isSidebarOpen ? 'pl-4 pr-1' : ''} pb-1 space-y-1`}>{children}</div>}
    </div>
  );
};

export default ProjectItem;